# Third-party notices: WISE² Management site ("We go live." redesign)

Prepared 2026-12-10 for review by Wise Two Legal. All WISE² code in this redesign
(`apps/website/app/(wego)/*`, `components/wego/*`, `lib/wego/*`,
`app/api/inquiries/route.ts`, `app/stills/*`) was written from scratch for this
project. No code was copied from other projects. No GPL/AGPL code is linked into it.

## A. Shipped with the site

| Component / asset | Version | License | Source | How it's used | Attribution |
|---|---|---|---|---|---|
| Next.js | 14.2.35 (existing dep) | MIT | https://github.com/vercel/next.js | App framework (already in `@wise2/website`) | © Vercel, Inc. MIT License |
| React / React DOM | 18.2.0 (existing dep) | MIT | https://github.com/facebook/react | UI runtime (already in `@wise2/website`) | © Meta Platforms, Inc. and affiliates. MIT License |
| Inter Tight (font) | Google Fonts v9, variable 100–900 | SIL Open Font License 1.1 | https://github.com/rsms/inter-tight · https://github.com/google/fonts/tree/main/ofl/intertight | UI/body typeface. Downloaded at build time by `next/font/google` and self-hosted from wise2.net. No Google requests at runtime. | Copyright 2022 The Inter Project Authors (https://github.com/rsms/inter-tight). Licensed under the SIL Open Font License 1.1. |
| Instrument Serif (font) | Google Fonts v5, Regular + Italic | SIL Open Font License 1.1 | https://github.com/Instrument/instrument-serif · https://fonts.google.com/specimen/Instrument+Serif | Display typeface ("We go live.", headings). Self-hosted the same way. | Copyright 2022 The Instrument Serif Project Authors (https://github.com/Instrument/instrument-serif). Licensed under the SIL Open Font License 1.1. |
| Studio floor image (`/stills/wise2-studio-floor.webp`) | 960×540 WebP derived 2026-12-10 | **Owner asset, provenance unverified** | `wise2-core/apps/website/public/brand/sound-labs-4k-hyperreal.png` (in Daniel's repo since before this work) | Off-air poster in the live player and share image | None claimed. **Daniel must confirm who made it and on what terms** (it looks like an AI render). Swap it if rights are unclear. |
| Glyphs ⬡ ⌁ ▶ ● → ◆ | Unicode | n/a (text characters) | Unicode | Decorative icons, rendered in the site fonts or system fonts | None needed |

No icon packs, stock photos, audio, analytics, embeds or paid services are used.

## B. Used only to build previews and screenshots on the box (not shipped)

| Tool | Version | License | Source |
|---|---|---|---|
| esbuild | 0.24.x | MIT | https://github.com/evanw/esbuild |
| puppeteer-core | 23.x | Apache-2.0 | https://github.com/puppeteer/puppeteer |
| TypeScript | 5.4.x | Apache-2.0 | https://github.com/microsoft/TypeScript |
| Google Chrome (headless) | system binary | Google Chrome ToS (tool only) | https://www.google.com/chrome/ |

## C. Planned components (referenced in the plan, not yet integrated). Licenses checked 2026-12-10

| Component | License (verified) | Planned use | Integration rule |
|---|---|---|---|
| Tone.js | MIT (github.com/Tonejs/Tone.js LICENSE.md) | In-browser audio engine for WISE² Studio | npm dependency, keep MIT notice |
| Web Audio API | Web standard | Audio graph in the browser | n/a |
| Yjs | MIT (github.com/yjs/yjs LICENSE) | Real-time collaboration (session state, presence) | npm dependency, keep MIT notice. The author asks commercial users to consider sponsoring. |
| waveform-playlist | MIT (github.com/WaveformPlayer/waveform-playlist LICENSE) | Multitrack waveform UI | npm dependency, keep MIT notice |
| Owncast | MIT (github.com/owncast/owncast LICENSE) | Self-hosted live channel; site embeds `/embed/video`, reads `/api/status` | Separate service, iframe and HTTP only |
| MediaMTX | MIT (mediamtx.org/docs/misc/license; binaries bundle MIT/BSD-3/Apache-2.0 deps incl. hls.js Apache-2.0) | Alternative RTMP/SRT/WebRTC/HLS media server | Separate service |
| OBS Studio | GPL-2.0-or-later | Broadcasting software on studio machines | Separate desktop app. Never linked into WISE² code. |
| Castopod | **AGPL-3.0** (github.com/ad-aures/castopod LICENSE.md) | Self-hosted podcast hosting; the site only reads its public RSS feed | **Run as a separate, unmodified service.** Do not link or copy its code into WISE² code. If it's ever modified, publish the modified source as AGPL requires. |
| ACE-Step v1 (3.5B) | Apache-2.0 (code repo; model card lists Apache-2.0) | Candidate self-hosted music generation | Separate GPU service. Keep notice. Disclose AI involvement on releases. |
| ACE-Step 1.5 | Code repo MIT. **Weights license to confirm on each Hugging Face model card before use.** | Candidate (lower VRAM) | Same |
| YuE (v1, M-A-P/HKUST) | Apache-2.0 since 2025-01-30; authors ask for attribution "YuE by HKUST/M-A-P". **YuE2 is CC BY-NC 4.0 (non-commercial): do not use for paid work.** | Candidate lyrics-to-song | Same, attribution required |
| Meta MusicGen | Code MIT, **weights CC-BY-NC 4.0** | **Excluded from paid/client/label work** (non-commercial only) | Internal experiments only, if at all |
| Stable Audio Open 1.0 | **Stability AI Community License** (free under $1M annual revenue, registration required, not OSI open source) | **Excluded** under the open-source-only rule | n/a |
