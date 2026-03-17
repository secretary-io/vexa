# Current — Active Work

> Shared protocol: [agents.md](../../../.claude/agents.md) — phases, diagnostics, logging, gate rules

## Why

Bots must be slim by default (no camera, no video, silent mic) while always ready to speak via TTS when called. Currently bots are heavy — camera streaming, PulseAudio noise, video processing.

## What

Push Teams RT to 90% certainty. Agents create their OWN meetings — never use human's meeting.

## How to create meetings (LEARNED)

**Google Meet:** `meet.new` via CDP on browser-1 (port 9222). Auto-creates + auto-joins.

**Teams:** Navigate Teams Meet sidebar → "Create a meeting link" → join as organizer. Browser-1 has Teams auth (Dmitry Grankin). See `features/browser-control/PLAYBOOK.md`.

**Auto-admit:** Run `features/bot-in-meeting/scripts/host-meeting.js --meeting-url <URL>`. Polls every 3s and clicks Admit. Requires `NODE_PATH=/home/dima/dev/playwright-vnc-poc/node_modules`.

**NEVER use human's meeting URL.** Create your own.

## Current state (2026-03-17 22:30)

**Working baseline committed (d790ea7):**
- Teams transcription WORKS — March 15 Teams files + HEAD shared code
- "one, two, three, four, six, seven." confirmed on real Teams meeting
- Google Meet at 92%
- But bots are HEAVY: camera ON, PulseAudio noisy, video streaming

## What slim means

| Behavior | Default (slim) | During /speak |
|----------|---------------|---------------|
| Camera | OFF | OFF |
| Incoming video | Disabled (track.enabled=false) | Disabled |
| Outgoing video | OFF | OFF |
| PulseAudio | Running but tts_sink gain=0 (silent) | gain=1 (audio flows) |
| Mic in meeting | ON (but silent — gain=0) | ON (TTS audio flows) |
| Transcription | Always on | Always on |
| Recording | Always on | Always on |
| Speaker metadata | Always on | Always on |

Key: PulseAudio is ALWAYS available (every bot can TTS). It's just SILENT by default. No separate tts_enabled flag needed — every bot is TTS-ready.

## Slim-down order (one change, test, next)

1. Remove camera from Teams join.ts (camera-ON branch) → test transcription
2. Mute tts_sink on startup in entrypoint.sh → test silence + transcription
3. Verify /speak unmutes, plays, re-mutes → test TTS works
4. Each step: rebuild, launch on Teams, human speaks, verify transcript

## What we learned

- Ring buffer broke speaker detection — removed, don't re-add
- Applying ALL changes at once = impossible to debug
- March 15 Teams code = known working baseline
- Shared code (index.ts, browser.ts) is safe
- Always test after EACH change
- Mock PASS ≠ real meeting PASS
- Bot can't hear itself — need two-bot pattern for TTS testing

## Gate

| Check | Score |
|-------|-------|
| Teams transcription (baseline, heavy bot) | 90 |
| Teams transcription (slim bot) | 0 (not tested) |
| Bot silent when idle | 0 (PulseAudio still noisy in baseline) |
| /speak works on slim bot | 0 (not tested) |
| Google Meet transcription | 92 |
