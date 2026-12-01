---
name: wise2-creative-dna
description: Apply the locked WISE² Creative DNA v1 (palette, typography, card geometry, status hierarchy, motion, anti-slop rules) when designing or editing any WISE² product UI, trading dashboard, command center, or on-brand illustration. Use before touching UI in wise2-core, wise2-trading, or every-day-trader-web, and whenever the user says "creative DNA", "WISE² style", "on-brand", or "style lock".
---

# WISE² Creative DNA

1. Read `.tastemaker/creative-dna-v1.md` (contract) and `.tastemaker/style-lock.md` (Tastemaker lock). Tokens: `.tastemaker/creative-dna-v1.tokens.css` and `.tastemaker/creative-dna-v1.tokens.json`.
2. Use the `tastemaker` skill (`.agents/skills/tastemaker/SKILL.md`) for build, audit, and study modes; it reads the lock above. Use `ideagram` (`.agents/skills/ideagram/SKILL.md`) only for editorial illustrations, with one cyan accent and no glow.
3. Hard rules: opaque dark surfaces with hairline borders; no glow, no glass on data cards, no gradients on data; only legal contrast pairings; status via label plus color; 12px card radius.
4. Trading safety invariants always apply: never fabricate P&L, backtests or telemetry; show `—` and "No verified data connected"; Don Deigo Sauce is NOT RUN / NO DATA YET until verified; human approval gate; paper default; visible brand is `WISE²`.
5. Don Deigo Sauce customer-facing views keep their own black/red/gold branding and are exempt from these tokens.
6. Before shipping run the Tastemaker audit and `scripts/anti_slop_scan.py`, and re-run `scripts/check_contrast.py --matrix` if a color role changes.
