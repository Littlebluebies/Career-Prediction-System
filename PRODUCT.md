# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Students (primary):** undergraduates of the Faculty of Mass Communication Technology, RMUTT, across four programmes (Film & TV, Advertising & PR, Digital Printing & Packaging, Creative Media Technology). Gen Z. They use the system once, for about 15–20 minutes, in a research session: on lab computers or notebooks with the researcher nearby, or on their own phones; both are equally likely.
- **Their job:** turn what they have done (skills, projects, work or internships, certificates) into a resume, see which career families it fits, and learn which skills to develop next.
- **Researcher (secondary):** the thesis author, on a laptop, watching quota, task success, Hit@3 and satisfaction, recording help requests by a 6-character session code, and exporting CSV.
- **Also sees it:** the thesis advisor and committee during demos.

## Product Purpose

A senior-thesis system that recommends the top 3 of 15 mass-communication career families from the skills in a student's resume, explains each recommendation through the matched skills and their evidence level, and shows the skill gap with development guidance. Success: students finish the four usability tasks without help (H3: ≥ 80%), rate satisfaction above 3.50, and leave with a printable resume and a clear next skill to develop.

## Positioning

Recommendations come from skills the student confirms, compared with what the job market for each career family asks for (ESCO and collected Thai job postings), and every recommended family shows which of the student's skills earned it. Each confirmed skill carries an evidence level from where the resume shows it (skill list, project, work), not a self-rating.

## Operating Context

- One page flow: consent + programme → profile (gender, 1–3 target families) → 5-part resume form → confirm skills → top-3 results + comprehension question → skill gap (pick at least one skill to develop) → print resume to PDF → questionnaire (after IOC) → done.
- Four timed usability tasks: resume form, confirm skills, read the #1 result, pick a skill to develop. Going back is allowed until results are shown.
- No login; temporary session; the 6-character session code is shown on screen for help requests.
- Researcher page behind a single password.

## Capabilities and Constraints

- Stack is fixed: Next.js + React + Tailwind CSS v4, Express API, Python AI service, PostgreSQL. No new dependencies.
- The flow, API calls, task timing, back-navigation rule, and print-to-PDF must keep working unchanged.
- Thai is the interface language; skill names are mostly English (ESCO), with Thai categories and English ESCO descriptions as help.
- Fonts: Mitr (display) and Anuphan (reading) through next/font, downloaded at build time and served by the app itself (ADR 0017); system fonts are the fallback.
- Copy rules: score means skill compatibility, never chance of being hired; a skill not found is "not yet found in the resume", never "missing"; the disclaimer that results are not a job guarantee stays visible.
- Contact details stay in the browser for the printed resume and are never sent.

## Brand Commitments

- Name: "ระบบแนะนำอาชีพและวิเคราะห์ช่องว่างทักษะ" (full name, no short name).
- Personality (stated by the owner): confidence, progress, perseverance. Using it should feel good for the student and like a step in developing themselves; it must not feel boring.
- Owner likes Apple-style minimalism, and wants it modern, creative and never dull or corporate; chose the Sticker Sheet world with a collectible-card reveal (Dec 2026).
- University / faculty identity (RMUTT logo, faculty colours): undecided; the owner wants to see one direction with it and one without. Faculty name appears as a footer line today.

## Evidence on Hand

- Real reference data: 15 career families, 1,236 skills (ESCO v1.2.1 + custom), Thai descriptions and example job titles for each family (`apps/web/lib/career-families.ts`).
- No testimonials, user counts, accuracy figures, or institutional endorsements exist; do not invent them.
- No logo or brand assets in the repo yet.

## Product Principles

1. The student's own evidence leads: every result is explained by skills they confirmed.
2. Encouraging, never judging: gaps are next steps, low scores are "not yet written down".
3. A research instrument first: the task flow stays identical for every participant.
4. Clear before clever on working steps; personality lives where the student reads results and decides what to develop.

## Accessibility & Inclusion

WCAG 2.1 AA. Thai text at 14px minimum; status never shown by colour alone; works on phones and lab computers.
