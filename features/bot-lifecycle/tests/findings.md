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

## Teams post_join_setup_error with tts_enabled:true (2026-03-17)

**Status:** INVESTIGATING

**Symptom:** Bot joins Teams, gets admitted, finds audio elements, starts MediaRecorder, starts speaker detection, detects host speaker, then crashes with `post_join_setup_error, Exit Code: 1`.

**Root cause analysis:**
- The error message was NOT being logged. `performGracefulLeave` received `errorDetails` but never printed it.
- Exhaustive static analysis of the entire recording chain (recording.ts, meetingFlow.ts) found no obvious throw site.
- The `.then()` chain in recording.ts page.evaluate completes speaker detection setup before the crash.
- The crash happens after all initialization, during the recording monitoring phase.
- Most likely candidates: (1) browser tab crash (OOM), (2) unhandled Redis command handler rejection, (3) Playwright page context destruction.

**Fixes applied:**
1. `index.ts`: Added error detail logging to `performGracefulLeave` — now logs `error_name`, `error_message`, first 5 lines of stack
2. `index.ts`: Added `.catch()` to Redis message handler (was fire-and-forget, unhandled rejections could crash Node.js >= 15)
3. `index.ts`: Added `process.on('unhandledRejection')` handler to catch stray rejections
4. `meetingFlow.ts`: Added error logging (name, message, stack) to both inner and outer catch blocks for `post_join_setup_error`
5. `recording.ts`: Wrapped `initializeTeamsSpeakerDetection` in try/catch (non-fatal) so speaker detection errors don't crash recording
6. `recording.ts`: Added error logging to `.catch()` handler in the Promise chain

**Next steps:** Deploy with improved logging, reproduce the crash, read the actual error message.

## Root cause: SFU audio forwarding (OPEN)

Google Meet SFU does not forward audio to bot when Chrome has `--use-file-for-fake-audio-capture=/dev/null`. Host sends 185K packets, bot receives 0. Fix: `voice_agent_enabled: true` uses PulseAudio instead. **UNVERIFIED** — needs testing.
