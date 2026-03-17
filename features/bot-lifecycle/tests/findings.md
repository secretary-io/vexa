# Bot Lifecycle Findings

## Certainty Table

| Transition | Platform | Score | Evidence | Last checked | To reach 90+ |
|-----------|----------|-------|----------|-------------|-------------|
| requested → joining | Google Meet | 95 | API + container spawn works, 10+ tests | 2026-03-17 | — |
| requested → joining | Teams | 85 | API works, mock + real tested | 2026-03-17 | More real meeting tests |
| joining → awaiting_admission | Google Meet | 80 | Bot navigates, clicks Ask to join. 3 real meetings. | 2026-03-17 | Test different meeting types |
| joining → awaiting_admission | Teams | 80 | Continue → Join now flow works on mock + real | 2026-03-17 | More URL formats |
| awaiting_admission → active | Google Meet | 50 | **FALSE POSITIVE.** Bot reports admitted while in lobby. UI indicators visible pre-admission. Host screenshot confirmed. | 2026-03-17 | Implement audio-based verification |
| awaiting_admission → active | Teams | 85 | Real lobby admission via CDP works. Host clicked admit, bot entered. | 2026-03-17 | Test with voice_agent_enabled |
| active (audio flowing) | Google Meet | 30 | SFU forwards 0 packets when bot has /dev/null audio. Need voice_agent_enabled:true. Unverified. | 2026-03-17 | Test with voice_agent_enabled:true |
| active (audio flowing) | Teams | 60 | Muted tracks accepted after fix. Real meeting: pipeline started but no transcription content yet. | 2026-03-17 | Test with active speakers |
| active → completed | Both | 90 | Graceful leave, alone-timeout (fixed), API delete all work | 2026-03-17 | — |

**Overall: 72/100** — Bottleneck: Google Meet admission false positive (50) and audio forwarding (30).

## Bugs found and fixed (2026-03-17)

1. **False-positive waiting room selectors** — `[role="progressbar"]`, `[aria-label*="loading"]` matched in-meeting elements
2. **Admission logic not definitive** — required `admissionFound && !lobbyVisible`. Fixed: Leave button = definitive
3. **Alone-timeout counted bot** — excluded `data-self-name` tile, threshold `=== 0`
4. **Teams muted tracks rejected** — removed `!track.muted` filter
5. **VAD model path wrong** — added correct Docker image path
6. **GC killed ScriptProcessor** — persist refs on `window.__vexaAudioStreams`

## Root cause: SFU audio forwarding (OPEN)

Google Meet SFU does not forward audio to bot when Chrome has `--use-file-for-fake-audio-capture=/dev/null`. Host sends 185K packets, bot receives 0. Fix: `voice_agent_enabled: true` uses PulseAudio instead. **UNVERIFIED** — needs testing.
