# Style lock — WISE² (Creative DNA v1)

Established: 2026-12-01. Source: user-specified WISE² palette + prior Research Dashboard lock (2026-09-29, preserved at `.tastemaker/locks/research-dashboard-2026-09-29.md`) + Ideagram Style DNA.
Full contract: `.tastemaker/creative-dna-v1.md` · tokens: `.tastemaker/creative-dna-v1.tokens.css` / `.tokens.json`.
Supersedes the 2026-09-29 lock for glass, glow and gradient rules. The palette, 12px card radius and GSAP default carry over.

## Palette
- Background: #050607 (role: page background, navy-black)
- Surface: #0A0D12 (role: cards/panels); Surface raised: #10151C (inputs, selected rows)
- Primary: #00D9FF (role: interactive, selected, focus ring, chart primary)
- Accent: #C4A369 gold (role: PAPER / DESIGN PREVIEW / pending-approval / premium, sparingly) · #00FF7F neon (role: verified-live health only)
- Danger (semantic addition): #FF5C6C (role: loss / halt / blocked only)
- Text primary: #F4F7FA — contrast vs background: 18.86 (AA pass)
- Text muted: #A9B6C3 slate body (9.82 on bg) · #7A8896 captions (5.59 on bg, 5.05 on raised)
- Button label color: #050607 on Primary cyan — contrast 11.94 (do not use white on cyan: 1.58)
- Dark mode: not needed — single dark mode only.

## Color contract
- Text-safe (>=4.5): text, slate, muted, cyan, neon, gold, danger on bg / surface / raised; #050607 label on cyan fill.
- UI-safe (>=3.0 and <4.5): muted/border (3.25), danger/border (3.93).
- Decorative (<3.0): hairline and border vs bg/surface; they separate regions only and never carry state alone.
- Forbidden pairings (<2:1): neon on cyan, neon on gold, gold on danger, text on cyan, text on neon.
- Adjustment note: no values nudged; matrix last run 2026-12-01 on the 12 roles above. Re-run `scripts/check_contrast.py --matrix` when a role is added.

## Typography
- Display/heading font: system sans stack — clean, no sci-fi display faces.
- Body font: same system sans. Numerics/tickers/timestamps: JetBrains Mono, tabular-nums.
- Scale: 12 label / 14 body / 16 body-lg / 20 section / 28 page-KPI / 32 hero-KPI; weights 400/500/600/700.

## Shape language
- Corner radius: 12px cards, 8px controls, 20px large sections, 999px pills.
- Shadow depth: none on cards (flat). No colored glow anywhere.
- Border usage: 1px hairline (#1C2530) for separation; hover/selected border #2B3947 or cyan 40%.

## Density & spacing
- Base unit: 4px.
- Content card internal padding: 24px. Compact/dense card internal padding: 12-16px (KPI tiles, rows).
- Gap between cards 16px; section padding 32px vertical / 24px horizontal.
- Overall density: dense, information-forward, calm.
- Section separation: hairline divider, fixed padding, no tint.

## Glass / glow / gradient (resolved)
- Data UI: opaque surfaces + hairline borders. No `backdrop-filter` on cards/charts/tables (sticky top bar and modal scrim only). No translucent card fills. No glow shadows. No gradients on data surfaces (flat cyan progress; the Cyan to Neon gradient is retired).
- Illustration (Ideagram): editorial flat, one accent (cyan), neutral/slate palette, zero neon glow, zero gradients, zero glass, <=3 baked-in words. No illustrations on trading/data screens.

## Mood descriptors
Quiet, instrument-grade, precise, trustworthy.

## Aesthetic mode
none

## Assets
- Anchor asset: none yet (no illustration anchor; trading surfaces are illustration-free).
- Asset style: Lucide-style outline icons, 1.5px stroke, currentColor.
- Illustration source used: n/a for trading UI; for onboarding/marketing use Ideagram recolor (`--accent "#00D9FF"`).
- Logo: preserve the existing WISE² mark; text brand is always `WISE²`.

## Motion
- Feel: quick and restrained.
- Curves: `--w2-ease: cubic-bezier(0.22, 1, 0.36, 1)`.
- Durations: hover/press 120ms · state 200ms · panel 320ms · hero once <=500ms. Stagger 50-80ms.
- Engine: CSS for hover/state; GSAP + ScrollTrigger for entrance, counters, agent graph.
- Pulse only for a verified-live indicator; reduced-motion disables non-essential motion.

## Trading safety invariants
Never fabricate P&L/backtests/telemetry; unverified = `—` + "No verified data connected"; Don Deigo Sauce = NOT RUN / NO DATA YET until verified; $50/trade, $100 daily cap, 3 entries, stop after 2 losses, flatten 15:55 ET shown as proposed research limits; human approval gate; paper default. Visible brand `WISE²` only; Don Deigo Sauce customer views keep their own black/red/gold branding and are exempt from these tokens.

## Quality Gates
- Show-don't-tell: visualizations + metrics over text
- Visual hierarchy: clear weight/color differentiation via the status hierarchy
- Restraint: no decorative motion, no glow, no gradients on data
- Contrast: only legal pairings
- Honesty: every data region has a mode label and real timestamp, or an explicit "No verified data connected"

**Mood**: Technical + Premium · **Audience**: operators, traders, analysts · **Tone**: professional, fast, trustworthy
