# Mobile & Voice Command API

Bearer JWT on all routes (`Authorization: Bearer <token>`). Base prefix: `/api`.

## Risk tiers (shared with Discord — `docs/DISCORD_BOT.md`)

| Level | Label | Mobile / watch behavior |
|------:|-------|-------------------------|
| 0 | Green | No confirmation |
| 1 | Orange | `requiresApproval` / `requires_confirm` — Approve or Deny |
| 2 | Red-Orange | Explicit approval (`confirm: true` or `confirm_token`) |
| 3 | Red | Confirmation phrase or token plus approval |

Voice map `approval: "gated"` maps to at least Level 1. `security.require_confirm_for` and destructive wording elevate to Levels 2–3.

---

## `GET /api/v1/mobile/status`

Aggregated infrastructure snapshot with graceful degradation.

**Response (200)**

```json
{
  "generatedAt": "ISO-8601",
  "nodes": { "relay": {}, "bridge": {} },
  "gpus": {},
  "docker": { "services": [{ "name": "string", "status": "string" }] },
  "ollama": {},
  "controlBridgeDetail": {},
  "relayFleet": {},
  "discord": {
    "guildId": "string",
    "bridgeConfigured": false,
    "configuredChannelCount": 0
  },
  "pendingApprovals": 0
}
```

---

## `POST /api/v1/mobile/command`

```json
{
  "command": "status wise2",
  "source": "razr | iphone | watch-ultra-3",
  "confirm": false
}
```

**Response (200)**

```json
{
  "status": "completed | queued | pending_approval | rejected | failed",
  "summary": "string",
  "spokenReply": "string",
  "requiresApproval": false,
  "approvalId": null,
  "jobId": null,
  "riskLevel": 0,
  "riskTier": "level_0_green"
}
```

Allowlisted ops text profiles: `status`, `services`, `logs`, `diagnose`, `restart`, `deploy`, `rollback`, `maintenance`, `emergency-stop`. Writes route through signed `control-relay` jobs when `CONTROL_RELAY_URL` and `WISE2_OPS_SIGNING_KEY` are set.

---

## `POST /api/v1/mobile/approvals/:id/decision`

```json
{ "decision": "approve | reject" }
```

Same response shape as `POST /api/v1/mobile/command`. Approve re-submits the stored action with `confirm: true` through the relay signer.

---

## Discord proxy (guild from `WISE2_DISCORD_GUILD_ID`)

Returns **501** with JSON when `WISE2_DISCORD_BRIDGE_URL` is unset:

```json
{
  "ok": false,
  "code": "DISCORD_NOT_CONFIGURED",
  "message": "...",
  "guildId": "...",
  "appId": "..."
}
```

| Method | Path | Query / body |
|--------|------|----------------|
| GET | `/api/v1/mobile/discord/channels` | — |
| GET | `/api/v1/mobile/discord/messages` | `channelId`, `limit` (default 25) |
| POST | `/api/v1/mobile/discord/messages` | `{ "channelId", "content" }` |

Channel allowlist: `WISE2_DISCORD_CHANNEL_IDS` (comma-separated). No invite URLs or channel IDs are hardcoded in source.

Voice intents: `discord.status` (readiness summary), `discord.post` (gated; **501** until bridge is live).

---

## `POST /api/v1/mobile/voice`

Alias of voice command flow with optional `audioBase64` (transcribed via `VOICE_ASSISTANT_URL`). Body: `{ "transcript"?, "audioBase64"?, "source", "confirm_token"? }`.

---

## Voice platform (`/api/v1/voice/*`)

Phrases and intents: `config/hermes/wise2-voice-command-map.v1.json` (15 commands + wake/arm/confirmation phrases).

### `POST /api/v1/voice/command`

```json
{
  "transcript": "Status check",
  "source": "watch-ultra-3 | ios | razr",
  "speak": true,
  "voice": "am_michael",
  "speed": 1.0,
  "confirm_token": null
}
```

```json
{
  "ok": true,
  "matched_intent": "mission.status",
  "approval": "none",
  "requires_confirm": false,
  "confirm_token": null,
  "reply_text": "string",
  "tts_url": "/api/v1/voice/playback/<id> | null"
}
```

Gated intents return `requires_confirm: true` and a short-lived `confirm_token` (5 minutes, single use).

### `POST /api/v1/voice/tts`

```json
{ "text": "1–2000 chars", "voice": "am_michael", "speed": 1.0, "lang": "en-us" }
```

Response: `audio/wav` from Kokoro (`WISE2_TTS_URL`, default `http://127.0.0.1:3015`).

### `GET /api/v1/voice/voices`

Proxies Kokoro voices list JSON.

### `GET /api/v1/voice/playback/:id`

Serves cached WAV when `speak: true` was requested on `/command`.

---

## `POST /api/v1/business-os/command`

When `BusinessOsModule` is enabled, free-text commands delegate to the voice map and mobile ops parser before legacy intents.

---

## Environment variables

| Variable | Purpose |
|----------|---------|
| `CONTROL_BRIDGE_URL`, `CONTROL_BRIDGE_TOKEN` | Status, Docker, GPU, Ollama via control-bridge |
| `CONTROL_RELAY_URL` / `WISE2_RELAY_URL` | Signed job submission |
| `CONTROL_RELAY_TOKEN` / `WISE2_RELAY_TOKEN` | Relay bearer token |
| `WISE2_OPS_SIGNING_KEY` | `keyId:secret` (secret ≥ 32 chars) |
| `MOBILE_DEFAULT_CONTROL_TARGET` | Default relay target alias (default `wise2`) |
| `MOBILE_CONTROL_ENVIRONMENT` | `production` \| `staging` \| `development` |
| `WISE2_DISCORD_GUILD_ID` | Guild id (default in env examples only) |
| `WISE2_DISCORD_APP_ID` | Application id metadata |
| `WISE2_DISCORD_BRIDGE_URL` | HTTP bridge when gateway is live |
| `WISE2_DISCORD_CHANNEL_IDS` | Comma-separated channel allowlist |
| `WISE2_TTS_URL` | Kokoro TTS base URL |
| `VOICE_ASSISTANT_URL` | `services/voice-assistant` transcribe endpoint |