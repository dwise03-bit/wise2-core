# WISE² notes for this promoted copy

- Promoted verbatim from `.claude/skills/tastemaker/` (wise2-core @ 0fd015e8). The original `.claude/skills/` copy is untouched.
- The upstream skill bundles a nested `ideagram/` folder. In this layout it is provided once, as the sibling skill `.agents/skills/ideagram/`; resolve any `ideagram/...` path in `SKILL.md` and `references/` there (for example `ideagram/scripts/recolor_undraw.py` is `../ideagram/scripts/recolor_undraw.py`).
- Project style lock: `.tastemaker/style-lock.md`. Contract: `.tastemaker/creative-dna-v1.md`. Loader skill: `.agents/skills/wise2-creative-dna/SKILL.md`.
- Audit before shipping UI: `python3 .agents/skills/tastemaker/scripts/anti_slop_scan.py <path>` and `python3 .agents/skills/tastemaker/scripts/check_contrast.py --matrix ...`.
