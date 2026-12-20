# VISION --- Design System & UI Specification

> **Design direction:** Dark atmospheric academic command centre with
> transparent glassmorphism, soft ambient colour glows, and a clean,
> data-rich dashboard.

## 1. Design vision

VISION should feel like a personal operating system for a student's
semester---not a generic college portal. The supplied HTML reference
establishes a dark blue-black canvas, blurred green/cyan/amber ambient
glows, translucent glass panels, green primary actions, yellow attention
accents, cyan study indicators, and a left navigation rail with a
two-column dashboard. The reference uses a four-card metric strip,
timetable and subject progress on the left, and deadlines and revisions
on the right. fileciteturn0file0L146-L157
fileciteturn0file0L217-L235 fileciteturn0file0L237-L276

**Keywords:** Atmospheric · Glass · Dark · Precise · Calm · Modular ·
Data-rich · Responsive

The interface should look premium without sacrificing readability or
speed. Glass effects are a visual layer, not a reason to reduce text
contrast.

## 2. Visual foundations

### Background

Use a deep blue-black background, not pure black. Recommended base:
`#0E1116`. Place soft, large, blurred ambient glows behind the app: -
Green near the upper-left. - Cyan/teal near the upper-right. - Muted
amber near the lower-left or centre. - Deeper green near the
lower-right.

Keep the glows low-opacity and static or very subtly animated. They must
never compete with content. The reference uses these four ambient glow
regions behind the transparent UI. fileciteturn0file0L146-L154

### Glassmorphism

Use transparent glass surfaces for the sidebar, main cards, dialogs,
popovers, and selected containers.

Suggested starting values: - Main cards:
`rgba(25, 32, 40, 0.30–0.45)`. - Sidebar:
`rgba(20, 25, 32, 0.30–0.40)`. - Nested rows:
`rgba(20, 25, 32, 0.20–0.30)`. - Borders:
`rgba(230, 237, 243, 0.10–0.20)`. - Blur: 16--24px for major panels;
8--14px for nested surfaces. - Backdrop saturation: 140--160%. - Add a
restrained shadow and a faint inset highlight.

**Avoid:** excessive blur, bright thick borders, heavy shadows, and
making every small element a separate glass card. Use stronger opacity
behind text and provide a solid fallback when `backdrop-filter` is
unsupported. The reference consistently combines translucent surfaces,
backdrop blur/saturation, fine borders, inset rings, and restrained
shadows. fileciteturn0file0L156-L157 fileciteturn0file0L237-L248

### Surface hierarchy

1.  **Canvas:** background and ambient glows.
2.  **Primary glass:** navigation, major cards, dialogs.
3.  **Nested surfaces:** timetable rows, tasks, list items, input
    groups.

Use accent-tinted surfaces only for selected, active, or semantic
states.

## 3. Colour palette

The dark palette below follows the supplied HTML design tokens.
fileciteturn0file0L47-L80

### Core dark palette

  Token                  Hex         Usage
  ---------------------- ----------- -------------------------------
  Background / surface   `#0E1116`   Main app canvas
  Surface lowest         `#090C10`   Deep inset areas
  Surface low            `#141920`   Nested surfaces
  Surface container      `#192028`   Main glass-card tint
  Surface high           `#222B35`   Elevated/hover surfaces
  Surface highest        `#2C3744`   Strong elevated surfaces
  Primary text           `#E6EDF3`   Headings and important values
  Secondary text         `#B8D0BF`   Supporting text
  Muted outline          `#7E9A87`   Muted borders and metadata
  Outline variant        `#34473A`   Subtle separators

### Accent palette

  -----------------------------------------------------------------------
  Role                    Hex                     Usage
  ----------------------- ----------------------- -----------------------
  Primary green           `#6EE755`               Main actions, safe
                                                  attendance, completed
                                                  states

  Primary container       `#2E8B22`               Green-tinted surfaces

  On primary              `#082900`               Text/icons on bright
                                                  green

  Secondary yellow        `#F7C948`               Deadlines, caution,
                                                  secondary emphasis

  Secondary container     `#9A6B00`               Amber-tinted surfaces

  On secondary            `#382600`               Text/icons on yellow

  Tertiary cyan           `#4CE0F5`               Study timer, time
                                                  metrics, informational
                                                  states

  Tertiary container      `#007685`               Teal-tinted surfaces

  On tertiary             `#003138`               Text/icons on cyan

  Error coral             `#FF7B72`               Below attendance
                                                  threshold, overdue,
                                                  destructive states

  Error container         `#7A120E`               Error-tinted surfaces
  -----------------------------------------------------------------------

### Semantic rules

-   **Green:** safe, attended, completed, active, positive progress.
-   **Yellow/amber:** approaching deadline, limited safe absences,
    medium priority, attention needed.
-   **Cyan/teal:** study time, timers, scheduling, informational
    metrics.
-   **Coral/red:** below attendance requirement, overdue,
    destructive/error states.
-   **Neutral:** ordinary information and inactive states.

Never rely on colour alone; pair it with a text label, icon, or status
indicator.

### Optional light theme

The reference also defines a light palette. Dark mode should remain the
default; light mode should be implemented as a complete theme rather
than a simple colour inversion.

  Token                  Hex
  ---------------------- -----------
  Background / surface   `#FAF8FE`
  Surface low            `#F4F3F8`
  Surface container      `#EFEDF3`
  Surface high           `#E9E7ED`
  On-surface             `#1A1B1F`
  Primary                `#1E6D00`
  Primary container      `#52A535`
  Secondary              `#765A00`
  Secondary container    `#FFCE4B`
  Tertiary               `#006973`
  Tertiary container     `#00A2B2`
  Error                  `#BA1A1A`

## 4. Typography

The reference uses Red Hat Text for display/headlines, Radio Canada Big
for body/title text, and Fira Code for labels and numeric data.
fileciteturn0file0L99-L118

  -----------------------------------------------------------------------
  Font                                Role
  ----------------------------------- -----------------------------------
  **Red Hat Text**                    Page titles, section headings,
                                      prominent metric values

  **Radio Canada Big**                Body copy, subject names, card
                                      titles, descriptions

  **Fira Code**                       Times, dates, percentages,
                                      counters, numeric metadata
  -----------------------------------------------------------------------

### Type scale

  Style               Size / line height   Weight Usage
  ----------------- -------------------- -------- --------------------------
  Display large                36 / 44px      700 Main page heading
  Display mobile               24 / 30px      700 Mobile page heading
  Headline large               22 / 28px      700 Section headings
  Headline medium              17 / 22px      700 Compact headings
  Title large                  18 / 24px      600 Card/subject titles
  Title medium                 15 / 20px      600 List-item titles
  Body medium                  14 / 20px      400 Main supporting text
  Body small                   12 / 18px      400 Metadata
  Label large                  13 / 18px      700 Buttons and labels
  Label small                  12 / 16px      600 Badges
  Mono medium                  14 / 20px      600 Important numeric values

Use tabular numerals for percentages, timers, dates, and counts. Use
Fira Code for compact data, not long paragraphs. Keep secondary metadata
quieter than primary content.

## 5. Layout and application shell

### Desktop shell

-   Persistent left navigation rail: approximately 240px wide.
-   Main content: flexible width; dashboard content max-width around
    1040px.
-   Page margin: 24px.
-   Standard card/section gap: 24px.
-   Large card padding: 24px; compact card padding: 16px.
-   Sidebar contains the VISION brand, semester context, navigation, and
    a compact study timer card near the bottom.

The reference's navigation rail is 240px and uses translucent glass; its
brand header includes VISION and semester/week context.
fileciteturn0file0L156-L168

### Navigation

Order: 1. Home 2. Attendance 3. Academics 4. Calendar 5. Tasks 6.
Analytics 7. Settings

Use Material Symbols Outlined icons. Active navigation gets a subtle
tinted glass background, green text, and fine green border. Inactive
links use muted text; hover introduces a faint surface tint. The
reference uses this seven-item navigation structure.
fileciteturn0file0L170-L200

### Main page header

Each page starts with: - Page title. - Contextual subtitle (date,
semester week, or summary). - Contextual actions aligned right on
desktop. - Actions wrap below the title on narrow screens.

Home actions may include **Extra Lecture** and **Quick Log**.

### Home dashboard grid

-   Four metric cards across the top on wide screens.
-   Below: 12-column bento grid.
-   Left region: approximately 7 columns.
-   Right region: approximately 5 columns.
-   Left: Today's Timetable and Subjects & Syllabus.
-   Right: Upcoming Deadlines and Scheduled Revisions.

This composition directly follows the supplied reference.
fileciteturn0file0L237-L276 fileciteturn0file0L276-L282

## 6. Component specifications

### Glass card

Use for dashboard sections, subject summaries, deadlines, and
analytics. - Translucent dark fill. - Backdrop blur and saturation. -
Thin low-opacity border. - Subtle inset highlight. - Soft shadow. -
Suggested radius: 22px.

### Compact glass row

Use inside cards for timetable entries, tasks, deadlines, and revision
items. - More transparent than its parent. - Smaller blur. - Fine
border. - Suggested radius: 14px. - Clear separation between title and
metadata.

### Metric cards

Each contains a small label, contextual icon, large value, and
supporting line. Home metrics: 1. Overall attendance. 2. Subjects
needing attention. 3. Weekly study time. 4. Next exam or important
event.

Use semantic accents while preserving a consistent card structure.

### Buttons

-   **Primary:** solid or strongly tinted green.
-   **Secondary:** translucent surface with subtle border.
-   **Quiet:** text/icon action with minimal surface.
-   **Destructive:** coral/red and confirmation for consequential
    actions.

Use pill-shaped buttons. Include hover, focus, pressed, and disabled
states. Provide accessible labels for icon-only controls.

### Badges and status chips

Use for attendance state, risk, priority, assignment state, and event
category. Examples: `88.9% · Safe`, `72.7% · Below 75%`, `Due tomorrow`,
`High`, `Submitted`. Keep chips compact, tinted, bordered, and
text-labelled.

### Progress bars

Use rounded tracks and solid semantic fills. Show the actual percentage
and attendance target nearby. Do not use colour alone to convey whether
attendance is safe.

### Forms and inputs

Use dark translucent fields with clear labels, visible focus rings,
validation messages, and consistent heights. Inputs should be more
opaque than decorative cards. Use appropriate date, time, number, and
selection controls.

### Dialogs and popovers

Use stronger opacity than ordinary cards, a clear title, concise
explanation, distinct primary action, and a backdrop overlay. On mobile,
use scrollable near-full-screen sheets where appropriate.

### Icons

Use Material Symbols Outlined, matching the reference. Icons support
text; they do not replace important labels.

## 7. Page-by-page design

### Home --- Semester Overview

Follow the reference composition: - Header with title, date, lectures
today, and semester countdown. - Quick actions: Extra Lecture and Quick
Log. - Four-card metric strip. - Left column: Today's Timetable;
Subjects & Syllabus. - Right column: Upcoming Deadlines; Scheduled
Revisions.

Timetable rows should show time, subject code/name, optional
room/faculty, attendance status, and quick actions. Subject rows should
show attendance percentage, safe-absence/recovery guidance, progress
bar, syllabus completion, and lecture count. Deadline cards show due
date/time, title, subject, priority, and status. Revision cards show
topic, subject, scheduled time, and a Start action. The supplied
reference demonstrates these content patterns.
fileciteturn0file0L280-L333 fileciteturn0file0L336-L377
fileciteturn0file0L382-L430

### Attendance

-   Overall attendance summary at top.
-   Subject cards/table and subject/date filters.
-   Lecture history grouped by date.
-   Present, Absent, Cancelled, and Pending states.
-   Safe-absence calculator and end-of-semester projection.
-   Quick actions: add extra lecture, cancel lecture, mark day off.

Subject detail should show attended/held, current percentage/target,
missed lectures, remaining planned lectures, maximum safe additional
absences, recovery guidance, and lecture history.

### Academics

-   Subject cards with credits and syllabus progress.
-   Expandable units and topic lists.
-   Topic status chips.
-   Revision scheduling.
-   Study-hour summaries.
-   Marks and assessment information.

Use nested rows rather than a large card for every topic.

### Calendar

Provide month, week, and agenda views. Categories: lectures,
assignments, exams, revisions/study sessions, custom events, and
holidays. Selecting a date opens that day's agenda. On mobile,
prioritise agenda view over a cramped month grid.

### Tasks

Provide Upcoming, Overdue, Completed, and All filters; subject and
priority filters; due date and status chips; compact rows; and a clear
create-task action. Use amber/coral accents sparingly.

### Analytics

Use glass panels for attendance trends, subject comparisons, study
hours, syllabus completion, assignment completion, and assessment marks.
Charts should have restrained gridlines, readable labels, clear legends,
and transparent or subtly tinted backgrounds.

### Settings

Group semester details, subjects/credits, timetable, holidays,
attendance requirements, appearance, notifications, export, and backup.
Separate destructive actions and require confirmation.

## 8. Interaction and motion

Use restrained, quick transitions: - State changes: 180ms, ease-out. -
Surface entry: 240ms, cubic-bezier(0.2, 0, 0, 1).

Use motion for hover/press feedback, navigation selection,
dialogs/drawers, expanding sections, and small progress updates. Avoid
constantly animated glows, large card movement, and long transitions
that slow attendance logging. Respect `prefers-reduced-motion`. These
timings follow the supplied reference tokens.
fileciteturn0file0L120-L132

## 9. Responsive behaviour

### Desktop

-   Persistent 240px sidebar.
-   Four metric cards in one row.
-   Two-column 7/5 dashboard.
-   Header actions aligned right.

### Tablet

-   Sidebar collapses to icon rail or drawer.
-   Metric cards use two columns.
-   Main dashboard stacks or uses balanced columns where space allows.
-   Tables may scroll horizontally or transform into cards.

### Mobile

-   Single-column content.
-   Sidebar becomes drawer or compact bottom navigation.
-   Header title and actions stack.
-   Metric cards use two columns where practical.
-   Timetable rows prioritise time, subject, and attendance action.
-   Calendar defaults to agenda/list view.
-   Dialogs become near-full-screen sheets.
-   Use comfortable touch targets; never hide essential actions behind
    hover.

## 10. Accessibility and readability

-   Maintain sufficient contrast on translucent surfaces.
-   Do not put important text directly over bright glow regions.
-   Provide visible keyboard focus.
-   Give all controls accessible names.
-   Never communicate status through colour alone.
-   Support keyboard navigation in menus, dialogs, and calendar.
-   Use semantic headings and landmarks.
-   Respect reduced-motion preferences.
-   Prevent clipped or overlapping text at narrow widths.

If glassmorphism reduces readability, increase surface opacity.
Legibility takes priority over visual transparency.

## 11. Design tokens for implementation

Centralise tokens in CSS variables or the Tailwind theme. Avoid
scattering raw hex values through components.

``` css
:root {
  color-scheme: dark;

  --vision-bg: #0E1116;
  --vision-surface-lowest: #090C10;
  --vision-surface-low: #141920;
  --vision-surface: #192028;
  --vision-surface-high: #222B35;
  --vision-surface-highest: #2C3744;

  --vision-text: #E6EDF3;
  --vision-text-secondary: #B8D0BF;
  --vision-text-muted: #7E9A87;

  --vision-primary: #6EE755;
  --vision-primary-container: #2E8B22;
  --vision-secondary: #F7C948;
  --vision-secondary-container: #9A6B00;
  --vision-tertiary: #4CE0F5;
  --vision-tertiary-container: #007685;
  --vision-error: #FF7B72;
  --vision-error-container: #7A120E;

  --vision-glass-card: rgba(25, 32, 40, 0.34);
  --vision-glass-nav: rgba(20, 25, 32, 0.34);
  --vision-glass-nested: rgba(20, 25, 32, 0.24);
  --vision-glass-border: rgba(230, 237, 243, 0.14);

  --vision-radius-sm: 8px;
  --vision-radius: 14px;
  --vision-radius-md: 18px;
  --vision-radius-lg: 22px;
  --vision-radius-xl: 28px;
  --vision-radius-pill: 9999px;

  --vision-space-1: 4px;
  --vision-space-2: 8px;
  --vision-space-3: 16px;
  --vision-space-4: 24px;
  --vision-space-5: 32px;
  --vision-section-gap: 40px;

  --vision-page-margin: 24px;
  --vision-transition-state: 180ms ease-out;
  --vision-transition-surface: 240ms cubic-bezier(0.2, 0, 0, 1);
}

.vision-glass {
  background: var(--vision-glass-card);
  border: 1px solid var(--vision-glass-border);
  -webkit-backdrop-filter: blur(20px) saturate(150%);
  backdrop-filter: blur(20px) saturate(150%);
  box-shadow:
    inset 0 1px 0 rgba(230, 237, 243, 0.06),
    0 12px 32px rgba(0, 0, 0, 0.16);
  border-radius: var(--vision-radius-lg);
}
```

Implementation notes: - Keep tokens centralised and use semantic
names. - Add a fallback background for unsupported backdrop filters. -
Keep ambient glows behind content and set `pointer-events: none`. -
Avoid expensive blur on many overlapping elements, especially on
low-powered devices. - Increase panel opacity on mobile if blur
performance or legibility is poor.

## 12. Preserve these reference characteristics

1.  Dark atmospheric canvas with green, cyan, and amber glows.
2.  Transparent glass sidebar and translucent glass cards.
3.  Green primary, yellow secondary, cyan tertiary, and coral error
    accents.
4.  VISION branding and semester context in the sidebar.
5.  Compact study timer card in the desktop sidebar.
6.  Strong page heading, contextual subtitle, and quick actions.
7.  Four summary metric cards on the Home page.
8.  Two-column bento layout for timetable/subjects and
    deadlines/revisions.
9.  Rounded cards, compact chips, fine borders, and restrained shadows.
10. Clear distinction between display headings, body text, and
    monospaced data.

## 13. Design quality checklist

-   [ ] Shared VISION colour and typography tokens are used.
-   [ ] Ambient glows are subtle and non-distracting.
-   [ ] Glass panels have readable text and sufficient opacity.
-   [ ] Radius, border, padding, and gaps are consistent.
-   [ ] Semantic colours are used consistently.
-   [ ] Controls have hover, focus, pressed, and disabled states.
-   [ ] Important statuses are not communicated through colour alone.
-   [ ] Desktop, tablet, and mobile layouts are usable.
-   [ ] Attendance and deadlines remain easy to scan.
-   [ ] Reduced-motion and backdrop-filter fallback are supported.
-   [ ] No essential action is hover-only.

**Final design principle:** VISION should look atmospheric and
distinctive, but feel fast, legible, and dependable. The glass effect
should frame the student's information---not obscure it.
