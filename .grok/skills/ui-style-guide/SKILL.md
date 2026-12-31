---
name: ui-style-guide
description: Refined rectilinear minimalism. Anti-bold Geist hierarchy, crisp hairline surfaces, independent dark console drawer, and strict 4px geometry. Use for any UI work.
---

## Philosophy

**Refined Minimalism (Rectilinear & Crisp)**

- No fieldsets, bubbles, or card soup. Define groups with vertical spacing (24–32px), clear titles, and occasional 1px hairline dividers.
- Sharp geometry. Maximum 4px radius. No 8px+ corners, pill buttons, or circular floating toggles.
- Anti-bold hierarchy. Never use font-weight 700. Hierarchy comes from size, negative letter-spacing, color, and weight 400 / 500 / 600 (ceiling).
- Tonal separation over shadows. Shadows only on floating overlays (menus, tooltips, modals).
- Independent console theme. Console drawer keeps its own dark (or soft light) palette even when the app is light.

## Colors

Never pure black on pure white. Soft slate canvases + charcoal/off-white ink.

```yaml
colors:
  console-bg: "#161B26"
  console-header-bg: "#1D2432"
  console-header-ink: "#94A3B8"
  console-ink-primary: "#DCE3EC"
  console-ink-muted: "#6E7B91"
  console-border: "#262F40"
  status-ready: "#059669"
  status-ready-dark: "#10B981"
  status-running: "#D97706"
  status-error: "#E11D48"
  status-idle: "#64748B"
  light:
    surface: "#F9FAFB"
    surface-subtle: "#F6F7F9"
    surface-hover: "#F3F4F6"
    row-selected: "#E5E7EB"
    nav-active-bg: "#EFF6FF"
    on-surface: "#1E293B"
    on-surface-secondary: "#526071"
    on-surface-muted: "#64748B"
    border: "#E2E8F0"
    border-strong: "#CBD5E1"
    primary: "#2563EB"
    on-primary: "#F8FAFC"
  dark:
    surface: "#11151C"
    surface-subtle: "#141821"
    surface-hover: "#171C26"
    row-selected: "#1B212C"
    nav-active-bg: "#162033"
    on-surface: "#E2E8F0"
    on-surface-secondary: "#94A3B8"
    on-surface-muted: "#64748B"
    border: "#232A36"
    border-strong: "#334155"
    primary: "#3B82F6"
    on-primary: "#1E1E1F"
```

## Typography

Icons: lucide (strokeWidth 1.65–1.75).  
Weights capped at 600. Negative letter-spacing on titles. `tabular-nums` on numbers.

- App UI: Geist
- Reading / long-form: Source Serif 4
- Console / code: Geist Mono

```yaml
typography:
  headline-lg: { fontFamily: Geist, fontSize: 24px, fontWeight: 500, lineHeight: 30px, letterSpacing: -0.48px }
  title-md:    { fontFamily: Geist, fontSize: 15px, fontWeight: 600, lineHeight: 18px, letterSpacing: -0.22px }
  title-sm:    { fontFamily: Geist, fontSize: 15px, fontWeight: 500, lineHeight: 20px, letterSpacing: -0.15px }
  body-md:     { fontFamily: Geist, fontSize: 14px, fontWeight: 400, lineHeight: 21px }
  body-sm:     { fontFamily: Geist, fontSize: 13px, fontWeight: 400, lineHeight: 18px }
  label-md:    { fontFamily: Geist, fontSize: 13px, fontWeight: 500, lineHeight: 17px }
  label-sm:    { fontFamily: Geist, fontSize: 12px, fontWeight: 500, lineHeight: 16px }
  caption-sm:  { fontFamily: Geist, fontSize: 12px, fontWeight: 400, lineHeight: 16px }
  reading-md:  { fontFamily: "Source Serif 4", fontSize: 15px, fontWeight: 400, lineHeight: 25px }
  mono-sm:     { fontFamily: "Geist Mono", fontSize: 12.5px, fontWeight: 400, lineHeight: 20px, fontFeature: tnum }
```

Fallback stacks (always append):  
Sans: `ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`  
Serif: `ui-serif, Georgia, Cambria, "Times New Roman", Times, serif`  
Mono: `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace`

## Layout & Spacing

- Sidebar: 252px expanded / 52px collapsed. Borderless caret in header (no bordered button).
- Top bar: 36px breadcrumb plus the 1px hairline, matching the collapsed console bar. Text is centered vertically. Uniform weight.
- Content: 28–32px horizontal padding, 24px vertical section spacing.
- Tables: sit on canvas, 1px hairline row dividers, 36–40px row height, tinted header.
- Console drawer: 36px collapsed bar, independent theme.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 28px
  page-margin: 32px
rounded:
  xs: 2px
  sm: 4px
  DEFAULT: 4px
  full: 9999px   # status dots only
```

## Motion

100ms state changes (ease-out). 200ms panel/drawer transitions. No bounce or loops.

## Voice

Plain, technical, concise. Sentence case for labels and subtitles. All-caps only for short sidebar group headers (11px / 500). Numbers: B/M for params, GB/MB for size, tabular-nums for timestamps.

## Component Rules

- Buttons: 4px radius, weight 500. One solid primary per view. Ghost / outlined / icon variants elsewhere. Destructive = muted crimson outline (solid only in confirm dialogs).
- Tables: no outer box. Header = surface-subtle + 500 weight. Numeric columns = tabular-nums.
- Markdown / AI output: force weight ≤ 500 on strong and headings. Inline code = mono + 2px radius + subtle tint. No heavy bold.
- Icons: 16px nav, 14px secondary. strokeWidth 1.65.
- Forms: labels above inputs, 4px radius, no fieldsets.
- Empty states: muted text + optional icon + ghost link. No illustrated cards.
- Scrollbars: slim (6px) and low-contrast inside console and virtualized tables.

## Settings (Appearance)

- App theme: Light | Dark | System
- Console theme: independent Dark | Light
- Font channels: App UI, Reading, Console/Code
- Console size: Compact 12px / Default 12.5px / Comfortable 13.5px

## Implementation Notes

Drive everything from CSS custom properties on `:root` and `[data-app-theme]` / `[data-console-theme]`. Override Mantine:

```css
:root {
  --app-bg: #f9fafb;
  --app-surface-subtle: #f6f7f9;
  --app-surface-hover: #f3f4f6;
  --app-row-selected: #e5e7eb;
  --app-nav-active-bg: #eff6ff;
}
[data-mantine-color-scheme="dark"] {
  --app-bg: #11151c;
  --app-surface-subtle: #141821;
  --app-surface-hover: #171c26;
  --app-row-selected: #1b212c;
  --app-nav-active-bg: #162033;
}

--mantine-font-family: var(--font-sans);
--mantine-heading-font-weight: 500;
--mantine-radius-default: 4px;
```

Prefer CSS Modules + variables over inline styles. Never let Mantine’s default 700 headings or large radii leak through.

## Quick Do / Don’t

**Do**
- Spacing + titles + hairlines for structure
- Weight 400/500/600 + negative tracking for hierarchy
- Independent console palette
- 4px max radius
- tabular-nums on numbers

**Don’t**
- Font-weight 700
- Card soup or fieldsets
- Pill buttons or 8px+ radii
- Pure #000 / #fff
- Heavy shadows on surfaces
- Bold in AI markdown
