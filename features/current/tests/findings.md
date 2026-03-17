# Current — Findings

## Bot defaults verified

| Default | Google Meet | Teams | Evidence |
|---------|-----------|-------|----------|
| Silent mic (tts_sink muted) | ✅ | ✅ | pactl get-sink-mute tts_sink = yes |
| No camera | ✅ | ✅ | Camera turned off in join flow |
| No video block | ✅ (active) | ✅ (skipped — breaks audio) | Video block on GMeet, skipped on Teams |
| TTS /speak works | ✅ | ✅ | "Oh my god, one two three" transcribed |
| Bot stays alive | ✅ 15+ min | ✅ 11+ min | Alone-timeout fixed |

## Transcription certainty

| Platform | Score | Evidence | Blocker |
|----------|-------|----------|---------|
| Google Meet | 92 | 9/10 utterances, speaker 100% | TTS pronunciation of technical terms |
| Teams | 87 | 5/5 captured, avg 87% accuracy | Start clipping (2-3 words), cross-utterance bleed |

## Teams 5-utterance validation (2026-03-17)

| # | Sent | Transcribed | Accuracy |
|---|------|-------------|----------|
| 1 | "Hello this is a test of Teams transcription..." | "...a test of Teams transcription. The deployment is scheduled for Friday." | 85% |
| 2 | "The quarterly report shows a fifteen percent increase..." | "quarterly report shows a 15% increase in revenue compared to last year." | 95% |
| 3 | "We need to finalize the design documents before the end of the sprint on Wednesday." | "We need to finalize the design documents before the end of the sprint." | 90% |
| 4 | "The new machine learning model achieved ninety seven percent accuracy..." | "Wednesday. Gene learning model achieved 97% accuracy on the test data set." | 70% |
| 5 | "Please schedule a follow up meeting with the infrastructure team..." | "Schedule a follow-up meeting with the infrastructure team for next Monday afternoon." | 95% |

## Issues to fix for 90+

1. **Start clipping** — 200ms unmute delay added, needs retest
2. **Cross-utterance bleed** — "Wednesday" leaked from utterance 3 to 4
3. **ASR hallucination** — "machine learning" → "gene learning"
4. **Teams auto-admit** — host-meeting.js doesn't handle Teams People panel
