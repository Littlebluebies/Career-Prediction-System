---
name: ระบบแนะนำอาชีพและวิเคราะห์ช่องว่างทักษะ
description: "Skill Record: a student's resume issued as a ruled record of evidenced skills, in Apple-bright minimalism."
colors:
  primary: "#0a5cff"
  primary-dark: "#0047cc"
  ink: "#1d1d1f"
  muted: "#6e6e73"
  line: "#d2d2d7"
  field: "#86868b"
  canvas: "#f5f5f7"
  surface: "#ffffff"
  success: "#1f7a3d"
  warning: "#a35200"
  error: "#c4211a"
  wash: "rgba(0, 0, 0, 0.05)"
  wash-strong: "rgba(0, 0, 0, 0.1)"
typography:
  display:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Sukhumvit Set\", \"Thonburi\", \"Segoe UI\", \"Leelawadee UI\", \"Noto Sans Thai\", Tahoma, system-ui, sans-serif"
    fontSize: "64px"
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: "-0.025em"
  display-compact:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Sukhumvit Set\", \"Thonburi\", \"Segoe UI\", \"Leelawadee UI\", \"Noto Sans Thai\", Tahoma, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: "-0.025em"
  numeral:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Sukhumvit Set\", \"Thonburi\", \"Segoe UI\", \"Leelawadee UI\", \"Noto Sans Thai\", Tahoma, system-ui, sans-serif"
    fontSize: "56px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.025em"
    fontFeature: "tnum"
  headline:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Sukhumvit Set\", \"Thonburi\", \"Segoe UI\", \"Leelawadee UI\", \"Noto Sans Thai\", Tahoma, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  title-lg:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Sukhumvit Set\", \"Thonburi\", \"Segoe UI\", \"Leelawadee UI\", \"Noto Sans Thai\", Tahoma, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  numeral-sm:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Sukhumvit Set\", \"Thonburi\", \"Segoe UI\", \"Leelawadee UI\", \"Noto Sans Thai\", Tahoma, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 600
    lineHeight: 1
    fontFeature: "tnum"
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Sukhumvit Set\", \"Thonburi\", \"Segoe UI\", \"Leelawadee UI\", \"Noto Sans Thai\", Tahoma, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 600
  lede:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Sukhumvit Set\", \"Thonburi\", \"Segoe UI\", \"Leelawadee UI\", \"Noto Sans Thai\", Tahoma, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: 1.625
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Sukhumvit Set\", \"Thonburi\", \"Segoe UI\", \"Leelawadee UI\", \"Noto Sans Thai\", Tahoma, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.625
  label-lg:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Sukhumvit Set\", \"Thonburi\", \"Segoe UI\", \"Leelawadee UI\", \"Noto Sans Thai\", Tahoma, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 500
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Sukhumvit Set\", \"Thonburi\", \"Segoe UI\", \"Leelawadee UI\", \"Noto Sans Thai\", Tahoma, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 500
  caption:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Sukhumvit Set\", \"Thonburi\", \"Segoe UI\", \"Leelawadee UI\", \"Noto Sans Thai\", Tahoma, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "20px"
rounded:
  field: "12px"
  panel: "16px"
  sheet: "28px"
  pill: "9999px"
spacing:
  hair: "4px"
  xs: "8px"
  sm: "12px"
  md: "16px"
  panel-x: "20px"
  lg: "24px"
  sheet-gap: "32px"
  sheet-pad: "40px"
  section: "80px"
  section-lg: "112px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "10px 24px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.primary-dark}"
  button-primary-disabled:
    backgroundColor: "{colors.wash}"
    textColor: "{colors.muted}"
  button-ghost:
    backgroundColor: "{colors.wash}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "10px 24px"
    height: "44px"
  button-ghost-hover:
    backgroundColor: "{colors.wash-strong}"
  button-cta:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    typography: "{typography.label-lg}"
    rounded: "{rounded.pill}"
    padding: "0 28px"
    height: "48px"
  button-cta-hover:
    backgroundColor: "{colors.primary-dark}"
  text-link:
    textColor: "{colors.primary}"
    typography: "{typography.label}"
  text-link-hover:
    textColor: "{colors.primary-dark}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.field}"
    padding: "12px 16px"
  chip:
    backgroundColor: "{colors.wash}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "6px 8px 6px 16px"
  choice-pill:
    backgroundColor: "{colors.wash}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "10px 20px"
  choice-pill-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
  option-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "16px"
  option-card-selected:
    backgroundColor: "rgba(10, 92, 255, 0.04)"
  record-sheet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
    padding: "40px"
  note-panel:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.panel}"
    padding: "16px 20px"
  error-panel:
    backgroundColor: "rgba(196, 33, 26, 0.08)"
    textColor: "{colors.error}"
    typography: "{typography.label}"
    rounded: "{rounded.field}"
    padding: "12px 16px"
  step-progress:
    backgroundColor: "{colors.line}"
    rounded: "{rounded.pill}"
    height: "3px"
  step-progress-fill:
    backgroundColor: "{colors.primary}"
  level-meter-filled:
    backgroundColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    width: "5px"
  level-meter-empty:
    backgroundColor: "{colors.line}"
    rounded: "{rounded.pill}"
    width: "5px"
  seal:
    textColor: "{colors.primary}"
    size: "96px"
---

# Design System: ระบบแนะนำอาชีพและวิเคราะห์ช่องว่างทักษะ

## Overview

**Creative North Star: "The Skill Record"**

What a student has done is evidence, and the system issues it as a record: an official transcript translated into Apple minimalism. Every step is written on a white record sheet laid on a light grey desk. Every skill is a ruled line carrying its evidence level as a three-bar meter and a numeral, and the top career family is stamped with a cobalt seal. Near-black ink does almost all the work; one electric cobalt marks what can be pressed, where the student is, and the seal.

Density is calm and generous: one sheet per step, one column, large headings set tight, and lists drawn as hairline-ruled lines rather than boxes. The personality the owner asked for (confidence, progress, perseverance) comes from scale and from the record filling up, not from colour, illustration or gradients: confirmed skill lines post into the record, and the rank-1 seal draws its ring once. The world refuses the career-app defaults of drop-shadowed soft cards, chunky progress bars and a gradient blue hero block.

This file records the world as built in `apps/web`, from the direction contract in `.impeccable/surfaces/apps-web-app-page-tsx.md`. Where the two differ, the build wins: the home display headline is 64px, not the contract's 56px, and the flow header shows a six-step list under a hairline instead of the words "step x of 6". University identity is not part of the world yet. The accent lives in one token, so a version with RMUTT or faculty identity is a planned token swap, not yet built.

**Key Characteristics:**
- Desk grey canvas, white record sheets with 28px corners, near-black ink, no shadows anywhere.
- One cobalt accent token for actions, the current step, selection and the rank-1 seal.
- Lists are ruled lines: hairlines between lines, a 1px ink rule where a record opens.
- A three-bar level meter, always beside the words "ระดับ N".
- One system sans stack, no downloaded font; weights 600 / 500 / 400; tabular numerals for every number read as data.
- One motion idea: lines post in and the seal draws once, both off under reduced motion.

## Colors

Apple-bright neutrals carry every page; a single electric cobalt is the only hue a student meets unless a status needs their attention.

### Primary
- **Record Cobalt** (#0a5cff): the only accent. Filled pill actions, chevron text links, the flow's hairline progress fill and the resume part segments, the border of a selected option card, native checkbox and radio tint (`accent-color`), the text caret, text selection (an 18% mix), focus rings (at 50%), and the rank-1 seal with its "อันดับ 1" word. It measures 5.27:1 against white, so it works both as white-on-cobalt button text and as cobalt link text.
- **Pressed Cobalt** (#0047cc): the hover state of every cobalt action and link. Never used at rest.

### Neutral
- **Record Ink** (#1d1d1f): headings, body, skill names, filled level-meter bars, the 1px rule that opens a record, and the fill of a selected choice pill. 16.8:1 on white.
- **Annotation Grey** (#6e6e73): hints, evidence descriptions, meta lines, steps not yet reached, rank 2–3 numerals. 5.07:1 on white and 4.66:1 on Desk Grey; it never sits on anything darker than the desk.
- **Hairline** (#d2d2d7): rules between lines, option-card borders at rest, empty level-meter bars, the progress track. At 1.51:1 on white it is a separator only, never a control boundary and never the only carrier of meaning.
- **Field Stroke** (#86868b): borders of text inputs, selects and textareas (3.62:1 on white, WCAG 1.4.11). Rules use Hairline; controls use Field Stroke.
- **Desk Grey** (#f5f5f7): the page canvas, the note panels inside a sheet (level legend, resume guidance, the comprehension question), and a 60% row-hover tint on selectable lines.
- **Sheet White** (#ffffff): record sheets, inputs, the skill-search dropdown, and the print background.
- **Wash** (black at 5%) and **Wash Strong** (black at 10%): ghost buttons, chips, unselected choice pills and the disabled primary button; Wash Strong is their hover. These come from Tailwind black-alpha utilities, not from the `@theme` block.

### Status
- **Filed Green** (#1f7a3d): confirmations on the researcher page (quota reached, help request saved), always with a check mark.
- **Open-Ring Amber** (#a35200): the open ring beside a skill not yet found in the resume. It reads as "next step", not failure, and always sits beside the words ยังไม่พบในเรซูเม่.
- **Correction Red** (#c4211a): error messages (red text on an 8% red tint, 5.14:1, led by the alert mark) and the hover of remove controls.

### Named Rules
**The One Cobalt Rule.** Cobalt marks only what can be pressed, where the student is, what they have selected, and the rank-1 seal. Headings, body copy, decorative icons and background fills never take it.

**The Never By Colour Alone Rule.** Every status also carries a mark, a numeral or words: a check for skills the student has, an open ring for skills not yet found, "ระดับ N" beside every meter, the alert mark beside every error.

**The One Accent Token Rule.** The accent lives in one token, `--color-primary` (with its hover partner `--color-primary-dark`), and everything cobalt reads it: buttons, links, progress, focus, selection, caret and the seal. A university-identity version (RMUTT logo or faculty colours) is planned as a swap of that token plus a footer mark; it is not built yet. Any replacement must keep at least 4.5:1 against white in both directions.

## Typography

**Display Font:** System sans stack (-apple-system / SF Pro Text and Sukhumvit Set on Apple devices, Segoe UI and Leelawadee UI on Windows lab computers, then Noto Sans Thai, Tahoma, system-ui)
**Body Font:** The same stack
**Label/Mono Font:** The same stack; the student flow has no mono face.

**Character:** One family that looks native on whatever device the student is holding, with nothing downloaded at build or run time. Hierarchy comes from size, weight and tight tracking, not from a second face.

### Hierarchy
- **Display** (600, 64px, 1.12, -0.025em): the home headline only; it drops to 40px below 640px.
- **Display Compact** (600, 40px, 1.12, -0.025em): the home headline on phones and the About page title at every width.
- **Numeral** (600, 56px, line-height 1, -0.025em, tabular): the rank-1 compatibility percentage (48px on phones) and the home sample's percentage (36px on phones); researcher headline figures use 44px.
- **Headline** (600, 32px, 1.25, -0.025em): the title of every record sheet, home section headings, the researcher page title; 28px below 640px.
- **Title Large** (600, 24px, 1.25, -0.025em): the rank-1 family name on phones (32px from 640px), About section headings, the home sample's family name (from 640px).
- **Numeral Small** (600, 28px, line-height 1, tabular): rank 2–3 percentages and the grey rank numerals beside them.
- **Title** (600, 19px): the record header label, home step names, family names in the gap list, rank 2–3 family names (21px from 640px).
- **Lede** (400, 19px, 1.625, Annotation Grey): the paragraph under a page title; Home sets it at 21px from 640px. A sheet's own hint is Body size in Annotation Grey.
- **Body** (400, 17px, 1.625 in paragraphs): running copy, input text, skill names on record lines (600 when the skill is the line's subject).
- **Label Large** (500, 17px): the large call-to-action pills on Home and About.
- **Label** (500, 15px): buttons, field labels, header links, the NextHint line under a form.
- **Caption** (400, 14px, 20px): meta lines, evidence descriptions, step names in the flow header, footers; group labels use it at 600 in Annotation Grey.

### Named Rules
**The One Family Rule.** One system sans stack for everything. No webfont, no display face; a self-hosted font needs an ADR first.

**The 14px Floor Rule.** No Thai text is set below 14px. Nothing in the build uses a smaller size.

**The Tabular Numerals Rule.** Every number read as data sets tabular numerals: percentages, levels, counts, step numbers and the session code. The session code also takes 0.05em tracking.

## Layout

Spacing runs on the 4px Tailwind grid. There is one working breakpoint, 640px; the researcher page adds a two-column grid at 768px.

- **Containers:** the student flow is a 768px column; Home and the researcher page are 1024px wide; About is a 672px reading column; the researcher sign-in is a 448px column centred on the desk.
- **Home:** a header line (system name left, "วิธีใช้งาน ›" right), then the display headline left-aligned on the desk, a lede, a row with the cobalt pill and a chevron link, and a grey meta line. Below sits the sample record sheet at full container width. Later sections use a 1fr / 2fr grid from 640px: heading on the left, a ruled list on the right. Sections sit 80px apart, 112px from 640px.
- **Flow:** a record header (system name, help link, "เลขที่" with the session code), a 3px hairline progress bar, a row of the six step names, then exactly one record sheet per step. Blocks on the page sit 24px apart (32px from 640px); page side padding is 12px on phones.
- **Inside a sheet:** 32px between blocks. Padding is 28px by 20px on phones and 40px from 640px. The action row sits at the bottom with back (ghost) at the start and forward (primary) at the end.
- **Record lines:** 16px vertical padding (12px in the gap list, 10px in matched-skill lists), hairlines between. On results the rank column is 64px wide (96px from 640px) and the matched-skill lines indent to align with the family name.
- **Print:** the app is hidden and a plain black-on-white resume prints instead, with 1px black section rules. No cobalt, no sheets.

## Elevation & Depth

The system is flat. No element casts a box-shadow; depth comes from three tonal layers (Desk Grey canvas, white sheet, Desk Grey note panel inside the sheet) and from rules. The only box-shadows the build emits are the Tailwind ring utilities used for focus and for the 1px selected ring on option cards; they mark state, not height.

### Named Rules
**The Flat Desk Rule.** Sheets lie flat on the desk. Separation comes from the white-on-grey step and from rules, never from a shadow.

## Shapes

The form language is the official record drawn in Apple's soft geometry: pill-shaped actions, generously rounded sheets, square-feeling ruled lines inside them.

- **Pill** (fully rounded): every button, chip and choice pill, level-meter bar ends, the progress track.
- **Sheet corners** (28px): record sheets, the home sample record, researcher panels.
- **Panel corners** (16px): note panels, option cards, the skill-search dropdown.
- **Field corners** (12px): inputs, selects, textareas, the error panel.
- **Rules:** 1px Hairline between lines; 1px Record Ink where a record opens.
- **Marks:** one drawn icon set on a 20-unit grid, 1.8 stroke, round caps and joins, sized to 1em so it sits in a line of text: check, open ring, alert, download, chevron.
- **The seal:** three concentric circles (a faint outer ring at 16% opacity, a 3px drawn ring with round caps, a 1px dotted inner ring) around a bold rank numeral.

### Named Rules
**The Ink Rule.** A 1px ink rule opens a record: above the results list, above the gap list, and under the home sample's header. Hairlines separate the lines inside it.

**The Ruled Line Rule.** Skills, results, steps, consent points and matched skills are lines separated by hairlines, not individual boxed cards. Boxes inside a sheet are reserved for note panels and for options the student selects.

## Components

### Buttons
Confident, round and quiet until pressed.
- **Shape:** full pill, at least 44px tall.
- **Primary:** Record Cobalt fill, white 15px / 500 label, 10px by 24px padding.
- **Hover / Focus:** hover shifts to Pressed Cobalt over 200ms. Focus is a 2px cobalt ring at 50% with a 2px offset.
- **Disabled:** Wash fill with a grey label and a not-allowed cursor, always with a NextHint line above it (15px, grey, right-aligned) that says what is still missing.
- **Ghost:** Wash fill with an ink label; hover is Wash Strong. Used for back, print, add another, and the researcher's refresh, sign-out and CSV actions.
- **Call to action:** 48px tall, 28px side padding, 17px / 500 label, cobalt; on the Home hero and the About footer. The repeat call to action lower on Home ("เริ่มเลย") is filled with Record Ink instead (hover at 85%); it is the only ink-filled button.
- **Text links:** cobalt at 15–17px, hover Pressed Cobalt, with the chevron written as text: "วิธีใช้งาน ›", and "‹ …" for a link back.

### Chips
- **Style:** Wash pill, 15px ink text, 6px vertical padding, 16px at the start and 8px at the end, holding a 32px round remove target that turns Correction Red on hover.
- **State:** no selected state; chips list what has already been added (resume skills, skills added on the confirm step, skills to develop).
- The remove control is currently a text "×" glyph, not a mark from the icon set; that is drift, not the pattern.

### Choice Controls
- **Choice pill** (single choice, such as gender): Wash pill, 10px by 20px; selected fills with Record Ink and white text; the hidden native radio carries focus, shown as the cobalt ring on the pill.
- **Option card** (multiple choice, such as target career families): white, 1px Hairline border, 16px corners, 16px padding, native checkbox at the top left. Hover darkens the border to Field Stroke; selected is a cobalt border plus a 1px cobalt ring over a 4% cobalt tint; once three are chosen the rest fade to 50%.
- **Checkboxes and radios** are native, 20px, tinted cobalt through `accent-color`.

### Cards / Containers
- **Record sheet:** Sheet White, 28px corners, no border, no shadow. A Headline title, an optional hint in grey Body, then blocks 32px apart.
- **Note panel:** Desk Grey, 16px corners, 16px by 20px padding, 15px text. It holds the resume guidance with its example, the level legend on the confirm step, and the comprehension question on the result step.
- **Shadow Strategy:** none (see Elevation & Depth).

### Inputs / Fields
- **Style:** white, 1px Field Stroke, 12px corners, 12px by 16px padding, 17px text, placeholder in grey at 80%. The label sits above at 15px / 500, with an optional 14px grey note below.
- **Focus:** the border turns cobalt and a 4px cobalt ring at 15% appears.
- **Skill search results:** a white list with 16px corners, a Hairline border and Hairline dividers; each row has the skill at 17px / 500, its Thai category in 14px grey, and an optional two-line description; rows tint Desk Grey on hover and focus.
- **Error:** the error panel (Correction Red text on an 8% red tint, 12px corners, the alert mark leading) announced with `role="alert"`.

### Navigation
- **Record header (flow):** the system name at 17px / 600 linking home, "วิธีใช้งาน ›" opening in a new tab so answers in memory survive, and "เลขที่" in grey followed by the session code in ink, 600, tabular, 0.05em tracking.
- **Step progress:** a 3px Hairline track with a cobalt fill whose width eases over 500ms. Under it, the six step names at 14px: finished steps show a check mark and grey text, the current step is ink at 600 with `aria-current="step"`, later steps show their numeral and grey text.
- **Resume parts:** five 4px segments, cobalt up to the current part and Hairline after, with part names under them from 640px (screen-reader only on phones). The current part is ink at 600; parts 3–5 stay disabled until at least one skill exists.
- **Disclosure rows** (gap list, results recap): a chevron mark that turns 90° over 200ms when open; the summary is a 19px / 600 family name with its rank numeral in grey and a "มีแล้ว N · ยังไม่พบ N" count at the end.
- **Group labels:** 14px, 600, Annotation Grey, sentence case ("ทักษะของคุณที่ทำให้ได้กลุ่มนี้", "คุณมีแล้ว"). The Hard Skill / Soft Skill legends on the confirm step are set uppercase with wide tracking; that is drift, not the pattern.

### Level Meter (signature)
Three 5px pill bars, 10px, 14px and 18px tall, 3px apart and bottom-aligned. The first N bars are Record Ink and the rest Hairline. The meter is decorative (`aria-hidden`) and is always followed by "ระดับ N" in tabular numerals: ink at 600 in evidence badges, grey in matched-skill lists. Level 1 copy never says low or missing ("ระบุไว้ในทักษะ (ยังไม่พบหลักฐานการใช้งานในเรซูเม่)"). A certificate is a separate small pill tag ("มีใบรับรอง", Hairline border, 14px ink), never a fourth bar.

### Record Line (signature)
A Hairline-ruled row: the skill name (17–19px, 600), where the resume shows it (14–15px grey), and the level meter with "ระดับ N" aligned to the end; on phones the source wraps under the name. On the confirm step each line carries a native checkbox and a Desk Grey hover tint, and posts into the record: a fade and 6px rise over 420ms on the ease-out-expo curve (cubic-bezier(0.16, 1, 0.3, 1)), staggered 40ms per line, skipped under reduced motion.

### Seal (signature)
Issued only to the rank-1 family: 64px on phones and 96px from 640px on the result page (64px and 80px on the home sample). Cobalt throughout. The main ring draws once (900ms, ease-out-expo, 200ms delay) on the result page and stays still on the recap and under reduced motion. The word "อันดับ 1" sits below as real 14px / 600 cobalt text, never inside the seal. Ranks 2 and 3 get a 28px grey numeral in the same column instead.

## Do's and Don'ts

### Do:
- **Do** write each step on exactly one white record sheet (28px corners) on the Desk Grey (#f5f5f7) canvas.
- **Do** pair every level meter with "ระดับ N" in tabular numerals.
- **Do** mark a skill not yet found with the amber open ring (#a35200) and the words ยังไม่พบในเรซูเม่.
- **Do** use pill buttons (at least 44px tall) for actions and chevron text links ("… ›") for navigation.
- **Do** put a NextHint line above every disabled forward button saying what is still missing.
- **Do** set -0.025em tracking on display, headline, title-large and numeral sizes.
- **Do** keep motion to the line post-in and the seal draw, both on cubic-bezier(0.16, 1, 0.3, 1) and both behind prefers-reduced-motion.
- **Do** use Field Stroke (#86868b) for control borders and Hairline (#d2d2d7) only for rules.
- **Do** change the accent only through `--color-primary` and `--color-primary-dark`.

### Don't:
- **Don't** add box-shadows to sheets, panels, cards or buttons.
- **Don't** use cobalt on headings, body text, decorative icons or background fills.
- **Don't** show any status by colour alone.
- **Don't** box individual skill or result lines as cards; they are ruled lines inside a sheet.
- **Don't** give ranks 2 and 3 a seal, or draw the seal more than once.
- **Don't** set Thai text below 14px.
- **Don't** load a webfont; fonts are system faces until an ADR says otherwise.
- **Don't** use red for skill gaps, low scores or skills not yet found; red is for errors the student must fix.
- **Don't** mark a skill not yet found with a cross; it gets an open ring.
