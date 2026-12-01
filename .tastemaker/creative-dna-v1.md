# WISE² Creative DNA v1

Status: **Locked v1** · Established: 2026-12-01 · Owner: Daniel Wise
Applies to: WISE² product UI (Trading Command Center, trading dashboards, Research Dashboard, internal tools).
Sources: Tastemaker `study`/style-lock workflow, Ideagram Style DNA (`.agents/skills/ideagram/references/style-dna.md`), and the prior Research Dashboard lock (`.tastemaker/locks/research-dashboard-2026-09-29.md`, preserved verbatim).

Machine-readable tokens: `.tastemaker/creative-dna-v1.tokens.css` and `.tastemaker/creative-dna-v1.tokens.json`. Those two files and this document are the single source of truth; apps copy tokens, they do not re-derive them.

## 1. One-sentence DNA

Dark, quiet, instrument-grade surfaces; one cyan interactive accent; neon only for verified-live health; gold only for paper/preview/caution; hairline borders instead of glow; numbers in tabular mono; motion that explains state and then gets out of the way.

## 2. Palette (locked)

| Role | Token | Hex | Use |
|---|---|---|---|
| Base / page | `--w2-bg` | `#050607` | Page background (Navy-black) |
| Surface | `--w2-surface` | `#0A0D12` | Cards, panels |
| Surface raised | `--w2-surface-raised` | `#10151C` | Inputs, selected rows, popovers |
| Hairline | `--w2-hairline` | `#1C2530` | Default 1px separation (decorative) |
| Border strong | `--w2-border` | `#2B3947` | Control edges, hover edge (decorative) |
| Text primary | `--w2-text` | `#F4F7FA` | Headings, key numbers |
| Text secondary (slate) | `--w2-slate` | `#A9B6C3` | Body, labels |
| Text muted (slate) | `--w2-muted` | `#7A8896` | Captions, timestamps, "no data" |
| Primary / interactive | `--w2-cyan` | `#00D9FF` | Links, selected state, focus ring, primary buttons, chart primary series |
| Healthy / verified-live | `--w2-neon` | `#00FF7F` | ONLY: verified-live feed OK, confirmed-positive state |
| Premium / paper / caution | `--w2-gold` | `#C4A369` | PAPER and DESIGN PREVIEW labels, pending-approval, premium badges |
| Danger / halt (semantic) | `--w2-danger` | `#FF5C6C` | Loss, risk breach, halted, blocked |
| White | `--w2-white` | `#FFFFFF` | Rare: logo, max-contrast icon |

`--w2-danger` is a **semantic addition** to the original four-color brand palette. It is for risk and loss state only, never decoration, never brand. Daniel should confirm it; the rest of the table is exactly the locked WISE² palette.

Verified contrast (WCAG, `tastemaker/scripts/check_contrast.py --matrix`):
- Text-safe (>=4.5): text/slate/muted/cyan/neon/gold/danger on bg, surface, and raised. (muted on raised is the floor at 5.05; slate on bg 9.82; gold on bg 8.49; danger on bg 6.76.)
- Button label on cyan fill: use `--w2-bg` (11.94).
- UI-safe (3.0-4.5): `muted/border` 3.25, `danger/border` 3.93.
- Decorative only (<3.0): `hairline` and `border` against bg/surface (1.3-1.7). They separate; they never carry state alone. State is carried by color + label/icon.
- Never pair: neon on cyan, neon on gold, gold on danger, text on cyan, text on neon (all < 2:1).

## 3. Status and accent hierarchy

1. **Cyan** = "you can act on this / this is selected".
2. **Slate** = neutral, offline, no data (default for anything unverified).
3. **Gold** = PAPER, DESIGN PREVIEW, awaiting human approval, caution.
4. **Neon** = verified-live and healthy. Never shown without a real timestamped source; never a default.
5. **Danger** = loss, breach, halt.

Mode labels (always visible on trading surfaces, text label required, never color alone):
`PAPER` (gold) · `DESIGN PREVIEW` (gold outline) · `OFFLINE` / `NO DATA` (slate) · `DELAYED` (gold) · `LIVE` (neon, only with verified feed + explicit authorization).

## 4. Typography

- UI/display: system sans stack `ui-sans-serif, system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`.
- Numerics, prices, tickers, timestamps, logs: `"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace`, with `font-variant-numeric: tabular-nums`.
- Scale (px): 12 label · 14 body · 16 body-lg · 20 section · 28 page/KPI · 32 hero KPI. Weights: 400 body, 500 label, 600 section, 700 page/KPI.
- Labels: 12px, uppercase allowed, letter-spacing 0.06em. No sci-fi display faces (Orbitron etc.) in new work; existing uses are migrated opportunistically, not in a drive-by.
- Brand mark in text is always `WISE²` (with the superscript two).

## 5. Geometry and surfaces

- Card radius **12px**; input/control radius 8px; large section 20px; pills 999px.
- Card padding 24px (dense tiles 12-16px). Gap between cards 16px. Section padding 32px vertical / 24px horizontal. 4px base unit.
- Separation by **1px hairline border**, not shadow.

## 6. Glassmorphism vs Ideagram anti-slop: resolution

The two sources conflicted (the Research Dashboard lock allowed glassmorphism, glow shadows and cyan-to-neon gradients; Ideagram forbids glass, glow and default gradients). Resolution for Creative DNA v1:

**Data/trading UI (cards, charts, tables, graphs, KPIs):**
- Clean, opaque dark surfaces (`--w2-surface`) with 1px `--w2-hairline` borders. On hover/selection the border moves to `--w2-border` or cyan at 40% alpha.
- **No** `backdrop-filter` on cards, charts or tables. **No** translucent card fills. Blur is allowed only on a sticky top bar or a modal scrim, where it exists to keep content legible beneath chrome.
- **No** glow: no `box-shadow` or `text-shadow` using cyan/neon/gold. The only "glow-like" element is a 2px solid cyan focus ring with 2px offset.
- **No** gradients on data surfaces. Progress and series use flat cyan. The old Cyan-to-Neon gradient fill is retired. Page background may use one subtle radial of `#0A0D12` only.
- No scale-on-hover above 1.01. Hover = border change and at most `translateY(-1px)`.

**Illustration / marketing imagery (Ideagram):**
- Editorial flat illustration only; one idea per image; exactly one accent (cyan by default) on a neutral/slate palette; generous whitespace; grounded scene; zero neon glow, zero gradients, zero glassmorphism, no baked-in text (<=3 short words if essential).
- Dashboards and trading screens carry **no illustrations, mascots, or stock imagery**. Empty states may use at most one Ideagram spot illustration, and only in non-trading onboarding surfaces.
- Prefer recoloring a real unDraw illustration (`ideagram/scripts/recolor_undraw.py --accent "#00D9FF"`) over generating one.

## 7. Motion

- Durations: 120ms (hover/press) · 200ms (state change) · 320ms (panel/enter) · up to 500ms (hero, once).
- Easing: `cubic-bezier(0.22, 1, 0.36, 1)` (`--w2-ease`). Stagger 50-80ms.
- Engine: CSS transitions for hover/focus/state; GSAP + ScrollTrigger (Tastemaker `assets/gsap-starter.js`) only for entrance reveals, counters and the agent graph.
- Pulse is reserved for a **verified-live** indicator. Offline/no-data/preview states never pulse, shimmer or animate counters toward invented values.
- `prefers-reduced-motion: reduce` disables all non-essential motion.

## 8. Trading safety invariants (non-negotiable, inherited by every WISE² trading surface)

- Never fabricate P&L, backtest metrics, equity curves, telemetry, fills, or latency. Unverified values render as an em dash (`—`) plus "No verified data connected".
- Show real timestamps and a mode label on every data region.
- Don Deigo Sauce strategy status stays **NOT RUN / NO DATA YET** until a real, independently verified backtest exists.
- Research limits shown as proposed, never as guarantees: $50 max risk per trade (including costs), $100 daily loss cap, max 3 entries, stop after 2 losses, flatten reminder 15:55 ET.
- Human approval gate: nothing executes without explicit human approval. Default mode is paper/replay. Fail closed on missing risk or journal state.
- A 100/100 checklist score is never labeled a probability.

## 9. Brand boundaries

- Visible brand is `WISE²` everywhere in WISE² product UI. Never "Every Day Trader" in user-facing text.
- **Don Deigo Sauce customer-facing views are independently branded** (black/red/gold) with no WISE² marks and no humans, per the trading handoff. Creative DNA v1 tokens must not be applied inside Don Deigo Sauce views. In the Command Center the Don Deigo Sauce *agent node* is a status tile and keeps its own red accent.

## 10. Adoption checklist for any new surface

1. Read this file and `.tastemaker/style-lock.md`; import `creative-dna-v1.tokens.css`.
2. Use only legal pairings from section 2; re-run `check_contrast.py --matrix` if a role is added.
3. Status via label + color (section 3). No color-only meaning.
4. Run Tastemaker `audit` (and `scripts/anti_slop_scan.py`) before shipping.
5. Confirm section 8 invariants are visible on screen.
