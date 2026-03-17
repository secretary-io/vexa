# Current — Findings

## Certainty

| Platform | Score | Evidence |
|----------|-------|----------|
| Google Meet RT | 92 | 9/10 utterances, speaker 100%, TTS works |
| Teams RT | 45 | Bot joins + hears audio but 0 transcription (ringBufferReady TDZ) |

## Active blocker
`Cannot access 'ringBufferReady' before initialization` — temporal dead zone in recording.ts line 864/676.
