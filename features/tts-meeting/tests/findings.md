# TTS Meeting Findings

## Certainty Table

| Check | Score | Evidence | Last checked | To reach 90+ |
|-------|-------|----------|-------------|-------------|
| TTS service responds | 0 | Not tested | — | POST /synthesize |
| Audio plays through bot | 0 | Not tested | — | paplay --device=tts_sink |
| Listener hears speaker | 0 | Not tested | — | NEW SPEAKER events |
| Keywords match | 0 | Not tested | — | 80%+ match |
| Speaker attribution | 0 | Not tested | — | Correct speaker per utterance |
| Language detection | 0 | Not tested | — | Russian = "ru" |
| Multi-speaker | 0 | Not tested | — | 3+ speakers |
| Rapid switching | 0 | Not tested | — | <1s gaps |

**Overall: 0/100** — Depends on bot-in-meeting delivering READY first.

## Dependency status
- bot-in-meeting: 53/100 (mock works, real meeting SFU issue open)
