# Bot In Meeting Feature Agent

> Shared protocol: [agents.md](../../../.claude/agents.md) — phases, diagnostics, logging, gate rules

## Scope

You are a **resource provider**. You deliver a ready-to-use bot that is IN a real meeting with audio flowing. Consumer agents (realtime-transcription, audio-recording, chat, speaking-bot) request this resource and verify their own features against it.

You compose: browser-control (meeting environment) + bot-lifecycle (state transitions) + platform knowledge (googlemeet/msteams/zoom).

## Why

Every product feature needs a bot in a meeting to test against. Without this resource, features test against mocks (capped at 90) or can't test at all (score 0). This agent bridges the gap between "it works on mock" and "it works on real meetings."

## What

### Resource: bot-in-meeting

**Input:** platform (google_meet/teams/zoom) + optional meeting type (standard/enterprise/etc.)

**Output:** `READY meeting_id=X bot_container=Y meeting_code=Z`

**Guarantees when READY:**
1. Real meeting exists, host is in it
2. Speaker bot admitted with `voice_agent_enabled: true` and `bot_name` set
3. Listener bot (DIFFERENT user) admitted with `voice_agent_enabled: true`
4. Both bots verified from host People panel
5. Speaker bot can speak via `/speak` endpoint
6. Listener bot receives audio from speaker (verified: `NEW SPEAKER` + `DRAFT` in logs)

**CRITICAL:** A bot cannot hear itself. The /speak endpoint mutes mic during capture. Speaker and listener MUST be separate bots on separate users (409 uniqueness constraint).

**If any guarantee can't be met → FAIL, not READY.**

### Two-bot pattern

The SFU needs bidirectional audio to forward. One bot speaks, the other listens.

**Speaker bot** — `voice_agent_enabled: true`, plays WAV through `tts_sink`. This bot IS a meeting participant that speaks. The SFU hears it as real audio.

**Listener bot** — `voice_agent_enabled: true`, joins same meeting, captures and transcribes what the speaker bot says.

The host browser just admits both bots. It doesn't need to produce audio.

### Sequential delivery process

```
1. Clean up stale bots
2. Create meeting (CDP → host browser)
3. Host joins meeting
4. Launch SPEAKER bot: POST /bots with voice_agent_enabled:true
5. Wait for speaker bot in lobby → host admits via CDP
6. Inject audio into speaker bot's tts_sink (WAV → paplay --device=tts_sink)
7. Verify speaker bot is speaking (host hears audio / SFU sees outbound packets)
8. Launch LISTENER bot: POST /bots with voice_agent_enabled:true (same meeting)
9. Wait for listener bot in lobby → host admits via CDP
10. Verify listener bot receives audio: NEW SPEAKER events in logs
11. Output: READY speaker_bot=X listener_bot=Y meeting_id=Z
```

### Scenario simulation

By controlling what the speaker bot says, we simulate any meeting:
- Play alice.wav → verify "Alice" transcription
- Play alice.wav then bob.wav → verify speaker switch
- Play overlapping audio → test attribution accuracy
- Play Russian audio → test language detection
- Play rapid-overlap scenario → test ring buffer

### Multiple resources

Can deliver multiple simultaneously:
- 2 speaker bots + 1 listener → multi-speaker meeting
- Speaker in Google Meet + Speaker in Teams → cross-platform test
- 5 meetings with 2 bots each → batch testing

Each resource is independent with its own READY state.

## Gate (local)

| Check | Score | Evidence | To reach 90+ |
|-------|-------|----------|-------------|
| Google Meet: READY delivered (mock) | 90 | Mock meeting, 3 speakers, audio flowing | — |
| Google Meet: READY delivered (real) | 95 | Bot 8862: NEW SPEAKER, 9 transcriptions in DB, alice.wav via tts_sink. voice_agent_enabled:true works. | Fix container auto-exit (~3-5min) |
| Teams: READY delivered (mock) | 85 | Mock pipeline works, 3 speakers | — |
| Teams: READY delivered (real) | 60 | Admission works, muted tracks fixed. Audio unverified. | Test with voice_agent_enabled + active speakers |
| Zoom: READY delivered | 0 | Not implemented | Browser-based Zoom join |
| Multi-resource (2 bots) | 0 | Not tested | Deliver 2 bots simultaneously |

**Overall: 65/100** — Google Meet real at 95. Two-bot pattern blocked by API uniqueness (0).

## Dependencies

- **browser-control**: [findings](../browser-control/tests/findings.md) — provides host browser, CDP, audio injection
- **bot-lifecycle**: [findings](../bot-lifecycle/tests/findings.md) — state machine reliability per platform
- **googlemeet agent**: admission selectors, false positive knowledge
- **msteams agent**: lobby selectors, voice-level detection

## Consumer agents

These agents request bot-in-meeting resources:
- **realtime-transcription** — needs READY to verify transcription pipeline on real meetings
- **audio-recording** — needs READY to verify recording capture + download
- **chat** — needs READY to verify chat read/write
- **speaking-bot** — needs READY to verify TTS audio reaches meeting
- **multi-platform** — needs READY on each platform to verify coverage
