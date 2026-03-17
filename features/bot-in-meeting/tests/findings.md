# Bot In Meeting Findings

## Certainty Table

| Resource | Score | Evidence | Last checked | To reach 90+ |
|----------|-------|----------|-------------|-------------|
| Google Meet READY (mock) | 90 | 3 speakers, audio flowing, transcription works | 2026-03-16 | — |
| Google Meet READY (real) | 30 | Bot reached active but SFU 0 inbound packets. voice_agent_enabled not tested yet. | 2026-03-17 | Test with voice_agent_enabled:true |
| Teams READY (mock) | 85 | Full pipeline, 3 speakers, muted tracks fixed | 2026-03-17 | — |
| Teams READY (real) | 60 | Admission via CDP works. Audio pipeline starts but no transcription content. | 2026-03-17 | Test with voice_agent_enabled + speakers |
| Zoom READY | 0 | Not implemented | — | Browser-based Zoom join |
| Multi-resource (2 bots) | 0 | Not tested | — | Deliver 2 simultaneously |
| Resource cleanup | 80 | Bots stop via API, containers removed | 2026-03-17 | Verify no orphan containers after 10 cycles |

**Overall: 53/100** — Mock works. Real meetings blocked by SFU audio forwarding issue.

## Approach change: TTS, not external audio injection

~~SFU audio forwarding~~ was the wrong problem. Bots speak via built-in TTS pipeline (`voice_agent_enabled: true`). No external audio injection needed. See `features/tts-meeting/` for conversation orchestration.

## Dependency certainty caps

| Dependency | Their score | Caps us at |
|-----------|-------------|-----------|
| browser-control: audio injection | 60 | 60 |
| bot-lifecycle: admission detection | 50 | 50 |
| bot-lifecycle: active (audio flowing) | 30 | **30** |

**System certainty = min(30, 50, 60) = 30 for real meetings.**
