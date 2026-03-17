# Hot Debug Skill

## Why

Bots are live browsers in real meetings. When something breaks, we need to debug FAST — not read logs after the container dies. Hot debug connects to the live bot and inspects what's happening in real time.

## What

A debug loop that:
1. Creates a meeting (Google Meet or Teams) via CDP
2. Launches bots with the right flags
3. Auto-admits bots (polls for admit button every 500ms)
4. Makes speaker bot talk via /speak
5. Checks listener bot transcription every 5s
6. Reports PASS/FAIL with evidence
7. If FAIL — connects to bot's browser to inspect DOM, audio state, WebRTC stats

All automated. No human in the loop except initial auth.

## Speed targets

| Step | Target | How |
|------|--------|-----|
| Rebuild bot image | <30s | Docker layer cache, only TypeScript recompile |
| Launch bot | <5s | Container start |
| Bot reaches lobby | ~25s | Can't speed up (browser navigation) |
| Admission | <1s | 500ms poll, auto-click |
| Speak + transcribe | <15s | TTS 3s + transmission + Whisper 5s + confirmation |
| **Total iteration** | **<90s** | Code change to verified result |

**Don't sleep(30). Poll.** Check every 2s if the bot is admitted. Check every 3s if transcription appeared. Exit as soon as you have the answer.

**Reuse meetings.** Don't create a new meeting every iteration. Keep the host in the meeting, just stop/start bots.

**Reuse images.** Docker layer cache means only the TypeScript compilation layer changes. Full rebuild should be <30s.

## How

### Quick test (one command)
```bash
# Google Meet — fully automated
node skills/hot-debug/run.js --platform google_meet

# Teams — needs host browser authenticated
node skills/hot-debug/run.js --platform teams --meeting-url <URL>
```

### The loop
```
create_meeting() → launch_speaker() → launch_listener() →
auto_admit() → wait(30s) → speak(5 utterances) →
wait(20s) → check_listener_transcription() →
validate_line_by_line() → report()
```

Each step has a timeout. If any step fails, report WHY and stop.

### Scripts
- `run.js` — the main debug loop
- `host-meeting.js` — create meeting + auto-admit (moved from bot-in-meeting)
- `create-google-meet.js` — CDP meeting creation
- `create-teams-meeting.js` — CDP Teams meeting creation
- `admit-bots.js` — poll for admit buttons, platform-aware

### What we learned (hardcoded knowledge)
- Google Meet: `meet.new` auto-creates + auto-joins. Bots auto-admitted.
- Teams: Meet sidebar → "Create a meeting link" → join. Bots need lobby admission.
- Teams admit buttons: People panel → lobby section → checkmark. NOT a simple "Admit" text button.
- Bot can't hear itself — need speaker + listener (two users, 409 constraint)
- `voice_agent_enabled: true` needed for Teams admission detection (TODO: decouple)
- Video block script breaks Teams audio — skip on Teams
- PulseAudio tts_sink muted by default, unmuted during /speak
- Auto-admit poll: 500ms for fast admission
- Bot reaches lobby in ~25s after launch
- Start clipping: first 200ms of TTS audio lost (speaker indicator lag)

### API tokens for testing
- Main: vxa_user_mZbCdNnQwmzU2rjyGcyCjj0is8Mx75ljtHgHsM2L
- Alice: vxa_user_AsujJTFgXEmHEn0K7LyqX7oyReeWGJcf7a1CPgLI
- Bob: vxa_user_hj9O73sADXTpOPQHGX2iKDTySLmb9LNO9kUIYyNo
- Carol: vxa_user_xxixlEp0b93WLwdhNVvN6LadmxhblHP56Z2tFTtv

### CDP browsers
- Browser-1: localhost:9222 (Google + Teams auth)
- Playwright: /home/dima/dev/playwright-vnc-poc/node_modules/
