# 📋 Work Order Brief: p3-minimal-ui-redesign

- **Date:** 2026-12-17
- **Supervisor Model:** Gemini 4 Neon
- **Assigned Worker Tier:** `Tier 2: flash`
- **Workspace Mode:** `inherit`

## 🎯 Goal
Apply a serene, cohesive **Minimalist & Swiss-Inspired UI Redesign** (synthesized from `ui-ux-pro-max` + `docs/MODERN_WEB_STANDARDS.md`) across Nodes-Notes' stylesheets while preserving 100% of component markup, TSX logic, accessibility, and Modern Web Guidance fallbacks.

## 🚫 Non-Goals
- Do NOT edit ANY `.tsx`, `.ts`, `.html`, or `.json` files — edit ONLY the CSS files listed in `Allowed Paths`.
- Do NOT remove or weaken any rules in `src/styles/overlays.css` (`dialog:modal`, `dialog::backdrop`, `dialog[open]`, `[popover]:where(:popover-open, .\:popover-open)`, `@supports (position-area: block-end)`, `@supports not (position-area: block-end)`, `[data-draggable='true']`, `@media (prefers-reduced-motion: reduce)`).
- Do NOT remove `:root { color-scheme: light dark; }`, `@media (prefers-color-scheme: dark)` fallback, `@supports (color: light-dark(...))`, or `::-webkit-scrollbar` fallback in `src/styles/tokens.css`.
- Do NOT use BEM class names or global `*` resets; keep every rule inside `@layer theme`, `@layer base`, or `@layer components` using logical properties.

## 🔒 Allowed Paths (Strict Write Guardrail)
Worker must ONLY modify files inside:
- `src/styles/tokens.css`
- `src/styles/overlays.css`
- `src/styles/app.css`
- `src/features/keep-grid/keep-grid.css`
- `src/features/note-editor/note-editor.css`
- `src/features/node-canvas/node-canvas.css`
- `src/features/workflow-planner/workflow-planner.css`
- `src/features/data-transfer/backup-popover.css`
- `src/features/shortcuts/shortcuts-dialog.css`
- `src/features/boards/board-switcher.css`
- `src/features/idea-linker/idea-linker.css`

## Reference Files to Read First
- `docs/MODERN_WEB_STANDARDS.md`
- `src/styles/tokens.css`
- `src/styles/overlays.css`
- `src/styles/app.css`
- `src/features/keep-grid/keep-grid.css`
- `src/features/note-editor/note-editor.css`
- `src/features/node-canvas/node-canvas.css`
- `src/features/workflow-planner/workflow-planner.css`
- `src/features/data-transfer/backup-popover.css`
- `src/features/shortcuts/shortcuts-dialog.css`
- `src/features/boards/board-switcher.css`
- `src/features/idea-linker/idea-linker.css`

## Design Direction (from `ui-ux-pro-max`: Minimalism & Swiss Style + WCAG Contrast)
1. **Refined Quiet Surfaces & Palette (`src/styles/tokens.css`):**
   - Light mode: Canvas `#fafafa`, Card `#ffffff`, Elevated `#f4f4f5`, Primary Text `#18181b`, Muted Text `#52525b` (≥ 4.5:1 contrast!), Hairline Border `rgb(24 24 27 / 0.09)`.
   - Dark mode: Canvas `#141517`, Card `#1b1c1f`, Elevated `#232529`, Primary Text `#f4f4f5`, Muted Text `#a1a1aa` (≥ 4.5:1 contrast!), Hairline Border `rgb(244 244 245 / 0.1)`.
   - Calm, focused single accent (`#0d9488` teal in light / `#2dd4bf` in dark, with crisp contrast text `#ffffff` / `#042f2e`), or keep subtle warm/teal distinction while ensuring every badge/button meets 4.5:1 contrast.
   - Refined low-saturation pastel Keep card colors (`coral`, `peach`, `sand`, `mint`, `sage`, `fog`, `storm`, `dusk`, `blossom`) with ultra-subtle tinted borders and guaranteed high text readability in both light and dark modes.
2. **Typography & Whitespace (`tokens.css`, `app.css`):**
   - Crisp heading tracking (`letter-spacing: -0.02em`), comfortable line-height (`1.55`), `font-variant-numeric: tabular-nums` on counts/badges/numbers.
   - Generous breathing room in `.workspace-main` (`max-inline-size: 80rem`, `margin-inline: auto`, clean padding).
3. **Minimal Topbar & Controls (`app.css`, `board-switcher.css`, `backup-popover.css`, `idea-linker.css`):**
   - Airy translucent topbar (`backdrop-filter: blur(12px)`, `background-color: color-mix(in srgb, var(--bg-card) 86%, transparent)` with `var(--bg-card)` fallback).
   - Minimal ghost-style action buttons, crisp segmented pill view-switcher, whisper-quiet borderless/soft search pill, clean focus-visible ring (`outline: 2px solid var(--color-accent); outline-offset: 2px`).
4. **Keep Cards & Overlays (`keep-grid.css`, `note-editor.css`, `overlays.css`, `shortcuts-dialog.css`):**
   - Keep Cards: hairline `1px` border, subtle `1px` hover lift + delicate shadow (`180ms cubic-bezier(0.2, 0, 0, 1)`), card footer actions gently dimmed (`opacity: 0.35`) at rest and revealed smoothly on `:hover` / `:focus-within` (and `opacity: 1` on `@media (hover: none)` for touch devices!).
   - Dialogs & Popovers: soft elevated shadow, crisp padding, generous vertical rhythm; preserve ALL `overlays.css` Modern Web Guidance selectors & fallbacks intact.
5. **Canvas & Workflow (`node-canvas.css`, `workflow-planner.css`):**
   - Clean minimalist canvas surface with subtle dot grid, crisp hairline node borders, refined muted status/stage chips (reduced visual noise), serene cluster frames (`GroupFlowNode`), and balanced Workflow stage cards.
6. **Reduced Motion & Pointer Affordance:**
   - Ensure `cursor: pointer` on clickable buttons/cards and wrap hover transforms/transitions cleanly with `@media (prefers-reduced-motion: reduce)` respect.

## ✅ Acceptance Criteria & Upfront Verification
1. [ ] `src/styles/tokens.css` uses the refined quiet light/dark surface palette, calm accent, soft pastel Keep colors with ≥ 4.5:1 text contrast, and preserves `color-scheme: light dark`, `@media (prefers-color-scheme: dark)` fallback, `@supports (color: light-dark(...))`, and scrollbar fallbacks. — Verified by: `read_file`
2. [ ] `src/styles/overlays.css` preserves all Modern Web Guidance rules (`dialog:modal`, `dialog::backdrop`, `dialog[open]`, `[popover]:where(:popover-open, .\:popover-open)`, `@supports (position-area: block-end)`, `[data-draggable='true']`, `prefers-reduced-motion`) while refining overlay polish. — Verified by: `read_file`
3. [ ] `src/styles/app.css` & `keep-grid.css` & `note-editor.css` deliver airy minimal topbar, whitespace rhythm, tabular numerals, and hover/focus-revealed card actions (touch-safe via `@media (hover: none)`). — Verified by: `read_file`
4. [ ] `node-canvas.css`, `workflow-planner.css`, `board-switcher.css`, `idea-linker.css`, `backup-popover.css`, `shortcuts-dialog.css` align cohesively with the Minimalist & Swiss Style system inside `@layer components` with logical properties and zero BEM/`*` resets. — Verified by: `read_file`
5. [ ] `npm run typecheck`, `npm run test:core`, and `npm run build` pass with exit code `0`, and ONLY the 11 CSS files are modified. — Verified by: command output + `check-scope.mjs`

## 🧪 Upfront Check Command(s)
```powershell
npm run typecheck; npm run test:core
```

## 📌 Required Worker Output Format
1. Modified CSS files list.
2. Exact command outputs observed (`typecheck` and `test:core`).
3. Evidence table mapping Acceptance Criteria (1–5) to exact `relative/path:line` citations verified via `read_file`.
