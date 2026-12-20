---
version: 1
slug: "apps-web-app-page-tsx"
primary_target: "apps/web/app/page.tsx"
related_targets: ["apps/web/app/analyze/page.tsx","apps/web/app/about/page.tsx","apps/web/app/researcher/page.tsx"]
---

# Surface brief: student web app (home, about, analyze flow, researcher)

Scope: whole web app redesign (replacement world). Home and About are Persuade; the analyze flow and the researcher page are Operate inside the same world. Audience: Gen Z mass-communication students, once, 15–20 min, on lab PCs and phones; the researcher on a laptop. Job: turn what they did into confirmed skills, see the top 3 of 15 career families, pick the next skill to develop. Constraints: flow, API, task timing, back-navigation rule and print-to-PDF unchanged; no new dependency; webfonts via next/font (ADR 0017). Owner rejects "dull" and "corporate".

## Direction contract

THESIS: Every skill the student has shown is a die-cut sticker they peel onto their own sheet; a skill gap is an empty kiss-cut slot waiting for the next sticker, never a hole. Refuses the category's soft-gradient quiz page with equal cards.

OWN-WORLD: lilac backing paper (#eceaff) under white sticker sheets with 32px corners; stickers are saturated pills (tomato, sun, mint, sky, grape, bubble) with a 4px white die-cut edge and a soft drop, set slightly off-angle; empty slots are 3px dashed pills with a plus; ink (#1d1a33) text and ink pill actions; violet (#5b3df5) only for focus, progress and links; Mitr for display and numerals, Anuphan for reading; evidence level as three stars plus "ระดับ N"; the rank-1 result is a collectible card with an iridescent holo frame on ink.

STORY: The student sees their own sheet filling as they work, learns which families their stickers point to, and leaves picking the next sticker to earn, feeling they gained something.

FIRST VIEWPORT: Home: headline left at 64–72px Mitr with the word "สติกเกอร์" set as a sticker; lede; ink pill CTA "เริ่มแปะทักษะแรก"; right half a white sample sheet holding 4 skill stickers, 3 dashed gap slots and a round result sticker 62%, labelled ตัวอย่าง. Flow: header with name, help link, session code as a tag, and six step slots that fill into stickers.

FORM: Sticker Sheet (candidate 7 of 7, re-roll 1) fused at the user's request with Photocard (candidate 1) for the rank-1 reveal; seed key 7381d316.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
