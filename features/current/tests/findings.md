# Current — Findings

## Certainty

| Platform | Score | Evidence |
|----------|-------|----------|
| Google Meet RT | 92 | 9/10 utterances, speaker 100%, TTS works |
| Teams RT | 87 | 5/5 utterances captured (DRAFT+CONFIRMED), minor accuracy issues |

## Teams RT — Detailed Results (2026-03-17)

### Setup
- Speaker bot 8971, Listener bot 8972, Teams meeting 9320087910670
- Both bots admitted and ACTIVE with per-speaker audio routing
- voice_agent_enabled:true, video block skipped, TTS via Piper at port 8002

### 5-Utterance Validation

| # | Sent | Transcribed | Score |
|---|------|-------------|-------|
| 1 | "Hello this is a test of Teams transcription. The deployment is scheduled for Friday." | "a test of Teams transcription. The deployment is scheduled for Friday." | 85% |
| 2 | "The quarterly report shows a fifteen percent increase in revenue compared to last year." | "quarterly report shows a 15% increase in revenue compared to last year." | 95% |
| 3 | "We need to finalize the design documents before the end of the sprint on Wednesday." | "We need to finalize the design documents before the end of the sprint." | 90% |
| 4 | "The new machine learning model achieved ninety seven percent accuracy on the test dataset." | "Wednesday. Gene learning model achieved 97% accuracy on the test data set." | 70% |
| 5 | "Please schedule a follow up meeting with the infrastructure team for next Monday afternoon." | "Schedule a follow-up meeting with the infrastructure team for next Monday afternoon." | 95% |

**Average accuracy: ~87%**

### What works
- DRAFT -> CONFIRMED pipeline functional on Teams
- Language detection: correct (en) for all utterances
- Speaker identification: consistent UUID across all 5 utterances
- Number transcription: "fifteen percent" -> "15%", "ninety seven percent" -> "97%"
- Per-speaker audio routing active via mainAudio streams

### Issues found
1. **Start clipping** — First 2-3 words of each utterance often lost. TTS audio ramp-up before sink routing stabilizes.
2. **Cross-utterance bleed** — Utterance 4 CONFIRMED text starts with "Wednesday." carried from utterance 3's tail. VAD/segmentation boundary issue.
3. **ASR error** — "machine learning" misheard as "gene learning" in utterance 4. Whisper hallucination.
4. **Tail clipping** — "on Wednesday" dropped from utterance 3 (then leaked into utterance 4).

### Previous blocker — RESOLVED
`Cannot access 'ringBufferReady' before initialization` — temporal dead zone in recording.ts. This is no longer blocking; transcription pipeline is functional.

### Host-meeting.js bug
The auto-admit script (`host-meeting.js`) did NOT click "Join now" for Teams meetings. It navigates to the URL but never joins. The host was sitting on the pre-join screen. Had to manually click "Join now" via CDP. The admit loop also can't find Teams admit buttons because Teams uses a different UI pattern (People panel, not a direct "Admit" button). Script needs Teams-specific handling.
