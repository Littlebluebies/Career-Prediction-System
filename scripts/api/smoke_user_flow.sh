#!/usr/bin/env bash
# End-to-end smoke test of the user flow API (RESUME_ONLY_DESIGN §3, §9).
# Needs the stack running with migrations + reference seed applied.
# Synthetic input only. Usage: bash scripts/api/smoke_user_flow.sh [base-url]
set -euo pipefail

BASE="${1:-http://localhost:4000/api/v1}"
step() { echo "--- $*"; }
call() {  # call METHOD PATH [JSON]  -> prints body, fails on success != true
  local body
  body="$(curl -sS -X "$1" "$BASE$2" -H "Content-Type: application/json" \
    ${SID:+-H "X-Session-Id: $SID"} ${3:+--data "$3"})"
  if ! echo "$body" | jq -e '.success == true' > /dev/null; then
    echo "::error::$1 $2 failed: $body" >&2
    exit 1
  fi
  echo "$body"
}

step "reference data"
major="$(call GET /reference | jq '.data.majors[0].major_id')"
call GET "/skills?q=premiere" | jq -e '.data | map(.skill_name) | index("Adobe Premiere Pro") != null' > /dev/null
# the picker explains unfamiliar ESCO names with their description
call GET "/skills?q=colour" | jq -e '.data[] | select(.skill_name == "colour grading") | (.description | length) > 0' > /dev/null

step "consent is required"
curl -sS -X POST "$BASE/sessions" -H "Content-Type: application/json" --data "{\"major_id\":$major}" \
  | jq -e '.error.code == "VALIDATION_ERROR"' > /dev/null

step "create session"
s="$(call POST /sessions "{\"consent\":true,\"major_id\":$major}")"
SID="$(echo "$s" | jq -r '.data.session_id')"
echo "$s" | jq -e '.data.short_code | test("^[A-Z0-9]{6}$")' > /dev/null

step "profile (questionnaire parts 1-2)"
call PUT /sessions/me/profile '{"gender":"FEMALE","target_families":["CF02","CF01"]}' > /dev/null

step "task 1 + resume form"
call POST /sessions/me/tasks/1 '{"event":"start"}' > /dev/null
r="$(call PUT /sessions/me/resume '{"content":{"skills_text":"Premiere, After Effects, ตัดต่อวิดีโอ, color grading","selected_skills":["Figma"],"projects":["Short film editing"],"experience":["Intern: cut ads in Premiere"],"certificates":["Figma certificate"]}}')"
echo "$r" | jq -e '.data.suggested_skills | map(.skill_name) | (index("Adobe Premiere Pro") and index("Figma") and index("edit digital moving images"))' > /dev/null
# evidence level (ADR 0016): experience -> 3, certificate is a flag, every skill has a level
echo "$r" | jq -e '.data.suggested_skills
  | (map(select(.skill_name == "Adobe Premiere Pro"))[0].evidence_level == 3)
    and (map(select(.skill_name == "Figma"))[0].has_certificate == true)
    and all(.evidence_level >= 1 and .evidence_level <= 3)' > /dev/null
call POST /sessions/me/tasks/1 '{"event":"finish","success":true}' > /dev/null

step "confirm skills -> top 3 career families"
skills="$(echo "$r" | jq -c '{skills: (.data.suggested_skills | map(.skill_name))}')"
res="$(call PUT /sessions/me/skills "$skills")"
echo "$res" | jq -e '.data.results | length == 3 and (map(.rank) == [1,2,3]) and all(.score >= 0 and .score <= 1)' > /dev/null
echo "$res" | jq -e '[.data.results[].skills[] | select(.status == "IDENTIFIED") | .evidence_level] | all(. != null)' > /dev/null
echo "$res" | jq -r '.data.results[] | "  \(.rank). \(.family_code) \(.family_name) \(.score) (\(.skills | length) gap skills)"'

step "result again + task 4 (pick a skill to develop)"
gap="$(call GET /sessions/me/result | jq -r '[.data.results[].skills[] | select(.status == "NOT_IDENTIFIED")][0].skill_name')"
call PUT /sessions/me/gap-selection "$(jq -cn --arg s "$gap" '{skills:[$s]}')" > /dev/null
call GET /sessions/me/result | jq -e --arg s "$gap" '[.data.results[].skills[] | select(.skill_name == $s) | .user_selected] | any' > /dev/null

step "wrong session is rejected"
curl -sS "$BASE/sessions/me/result" -H "X-Session-Id: 00000000-0000-0000-0000-000000000000" \
  | jq -e '.error.code == "SESSION_NOT_FOUND"' > /dev/null

step "researcher: wrong password is rejected, then sign in (.env.example password)"
code="$(echo "$s" | jq -r '.data.short_code')"
curl -sS -X POST "$BASE/researcher/login" -H "Content-Type: application/json" --data '{"password":"nope"}' \
  | jq -e '.error.code == "WRONG_PASSWORD"' > /dev/null
curl -sS "$BASE/researcher/overview" | jq -e '.error.code == "RESEARCHER_AUTH_REQUIRED"' > /dev/null
TOKEN="$(curl -sS -X POST "$BASE/researcher/login" -H "Content-Type: application/json" --data '{"password":"change_me"}' | jq -r '.data.token')"
auth=(-H "Authorization: Bearer $TOKEN")

step "researcher: overview, help request, CSV export"
curl -sS "$BASE/researcher/overview" "${auth[@]}" \
  | jq -e '.data.quota_per_program == 43 and (.data.quota | length) == 4 and (.data.hit_at_3 | map(select(.grouping == "ALL")) | .[0].sessions) >= 1' > /dev/null
curl -sS -X PATCH "$BASE/researcher/sessions/$code/help" "${auth[@]}" -H "Content-Type: application/json" --data '{"task_no":2}' \
  | jq -e '.success' > /dev/null
curl -sS "$BASE/researcher/export/tasks.csv" "${auth[@]}" | tr -d "\r" | grep -q "^$code,[^,]*,2,.*,true$"
curl -sS "$BASE/researcher/export/extraction.csv" "${auth[@]}" | grep -q "Adobe Premiere Pro"

echo "USER FLOW SMOKE TEST PASSED"
