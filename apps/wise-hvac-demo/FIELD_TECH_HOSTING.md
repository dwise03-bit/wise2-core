# WISE² HVAC Field Tech — hosting profiles

Field Tech lives in `apps/wise-hvac-demo` (Next.js, port **3024**, base path `/wise-hvac-demo/field-tech`).

## Environment quick reference

| Variable | Purpose |
|----------|---------|
| `WISE_HVAC_DEMO_MODE=true` | Skip Google sign-in; local demo jobs API |
| `WISE_LOCAL_AI_URL` | OpenAI-compatible base (e.g. Ollama `/v1`) |
| `WISE_LOCAL_AI_MODEL` | Commercial-safe model name on that host |
| `OPENAI_API_KEY` | Optional cloud fallback after local timeout |
| `WISE_HVAC_BIND_HOST` | Listen address (`127.0.0.1` on Ally, `0.0.0.0` on servers) |

Copy `env.example` to `.env.local` before running (repo `.gitignore` blocks committing `.env.example`).

## ASUS ROG Ally (Windows, offline + local AI over Tailscale)

1. Install Node 20+ and pnpm; from repo root: `pnpm install`.
2. Copy `apps/wise-hvac-demo/env.example` → `apps/wise-hvac-demo/.env.local`.
3. Set `WISE_HVAC_DEMO_MODE=true`, point `WISE_LOCAL_AI_URL` at your reachable Ollama or llama-server (Tailscale hostname).
4. From `apps/wise-hvac-demo`: `pnpm dev` → open `http://127.0.0.1:3024/wise-hvac-demo/field-tech`.
5. Use the built-in controller: D-pad / left stick moves focus, **A** activates, **B** backs out, **LB/RB** changes bottom tabs.

Production build on the Ally: `pnpm build && pnpm start` (or `bash start-production.sh` after `node server.js` exists from standalone build).

## Ubuntu `wise2` (demo + local Ollama)

```bash
cd /path/to/wise2-core/apps/wise-hvac-demo
cp env.example .env.local
# WISE_HVAC_DEMO_MODE=true
# WISE_HVAC_BIND_HOST=0.0.0.0
# WISE_LOCAL_AI_URL=http://127.0.0.1:11434/v1
pnpm build
pm2 start ecosystem.config.cjs --only wise-hvac-demo-field
```

Reach from Tailscale: `http://<wise2-tailscale>:3024/wise-hvac-demo/field-tech`.

## Raspberry Pi `wise2-pocketnode5`

Same as `wise2`, typically with `WISE_LOCAL_AI_URL` aimed at llama-server on the node or back at `wise2` Ollama. Use `WISE_HVAC_BIND_HOST=0.0.0.0` and keep `WISE_HVAC_DEMO_MODE=true` for zero Google dependency on the LAN.

## PM2 profiles

`ecosystem.config.cjs` includes:

- `wise-hvac-demo` — production-style (auth required unless env overridden)
- `wise-hvac-demo-field` — demo mode + Tailscale-friendly defaults (document env in file)

## Diagnostic engine transparency

`/api/field/diagnose` returns `diagnosticEngine` (`local-ai` | `cloud-ai` | `offline-rules`) and `diagnosticEngineLabel` for UI. Order: **Local AI** → **Cloud AI** (if keyed) → **Offline Rules** + structured IMP fields.

Blocked from auto-discovery: names matching Qwen and `wise2-rea-fast` (set an explicit commercial-safe `WISE_LOCAL_AI_MODEL` instead).