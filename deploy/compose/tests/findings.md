# Compose Testing Findings - 2026-03-17

## Changes Applied
1. **Mic mute removed from join flows** — Google Meet (`join.ts` lines 52-59 removed) and Teams (`join.ts` Step 5b block removed, `teamsMicMuteSelectors`/`teamsMicUnmuteSelectors` imports removed). Both bots join successfully without mic mute.
2. **PulseAudio tts_sink mute on startup** — `entrypoint.sh` now runs `pactl set-sink-mute tts_sink 1` after creating the sink. Confirmed in container logs.
3. **TTS playback mute/unmute cycle** — `tts-playback.ts` now calls `setTtsSinkMute(false)` before every playback method and `setTtsSinkMute(true)` on exit/error/stop/interrupt. Verified: sink unmuted during playback, muted after.

## Test Results (Teams meeting 9320591467518)
| Check | Result |
|-------|--------|
| Build succeeds | PASS |
| Bot-manager restart | PASS |
| Alice (tts_enabled) admitted | PASS |
| Bob (listener) admitted | PASS |
| No noise (PulseAudio mute) | PASS — tts_sink muted on startup, muted between TTS |
| Bots stay alive 3+ min | PASS — 6-9 min uptime observed |
| TTS playback works | PASS — 5 utterances, all 200 OK from TTS service |
| Bob receives audio | PASS — 6447 inbound packets, 463KB |
| Transcription output | **FAIL** |

## Blockers
**Teams speaker detection never fires SPEAKER_START** — 38 SPEAKER_END events, 0 SPEAKER_START. The `ringBufferReady` initialization error (`Cannot access 'ringBufferReady' before initialization`) may be the root cause. Without SPEAKER_START, the per-speaker transcription pipeline never activates. This blocks all transcription on Teams.

## Cannot Achieve RT 90
Transcription RT cannot be evaluated because the speaker detection bug prevents any transcription output. The three code changes are correct and verified, but the pre-existing speaker detection issue blocks the test target.
