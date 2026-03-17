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
2. Audio is playing through host mic (48kHz stereo WAV via fake capture)
3. Bot is admitted (verified from host People panel, not bot self-report)
4. Bot is receiving remote audio (verified: `NEW SPEAKER` events in bot logs)
5. Bot launched with `voice_agent_enabled: true`

**If any guarantee can't be met → FAIL, not READY.**

### Single sequential process

No inter-agent communication mid-flow. One agent does everything:

```
1. Clean up stale bots
2. Create meeting (CDP → host browser)
3. Ensure 48kHz stereo WAV exists in host container
4. Host joins meeting, mic unmuted
5. Launch bot: POST /bots with voice_agent_enabled:true
6. Wait for bot in lobby (poll host People panel)
7. Admit bot (click Admit from host CDP)
8. Verify host side: bot in "In the meeting" section
9. Verify bot side: NEW SPEAKER events within 15s
10. Output: READY
```

### Multiple resources

Can deliver multiple simultaneously:
- Bot in Google Meet + Bot in Teams meeting
- 5 bots in 5 different meetings (batch testing)
- Host + 3 attendance bots (multi-participant)

Each resource is independent with its own READY state.

## Gate (local)

| Check | Score | Evidence | To reach 90+ |
|-------|-------|----------|-------------|
| Google Meet: READY delivered (mock) | 90 | Mock meeting, 3 speakers, audio flowing | — |
| Google Meet: READY delivered (real) | 30 | Bot reached active but SFU 0 packets. Need voice_agent_enabled. | Test with voice_agent_enabled:true |
| Teams: READY delivered (mock) | 85 | Mock pipeline works, 3 speakers | — |
| Teams: READY delivered (real) | 60 | Admission works, muted tracks fixed. Audio unverified. | Test with voice_agent_enabled + active speakers |
| Zoom: READY delivered | 0 | Not implemented | Browser-based Zoom join |
| Multi-resource (2 bots) | 0 | Not tested | Deliver 2 bots simultaneously |

**Overall: 53/100** — Real meetings blocked by SFU audio forwarding. Mock works.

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
