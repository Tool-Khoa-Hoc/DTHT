## `group-histories-rs` in Rust

![group-histories-rs report card](card.svg)

| | |
| --- | --- |
| Unit | `src/lib/admission/cutoffs.js` (TypeScript/JavaScript) |
| Recorded cases matched | 13 / 13 |
| Speedup, call included | 14x slower (geometric mean) |
| Fallback to the original | 0.0% (0 of 13 cases) |
| Switched on | off |
| End state | not chosen |

| Function | Cases | Original per call | Rust per call | Speedup |
| --- | ---: | ---: | ---: | ---: |
| `groupHistories` | 13 | 135.1 µs | 1.9 ms | 14x slower |

### Kept in TypeScript/JavaScript

| Export | Where | Reason |
| --- | --- | --- |
| `loadCutoffsFromSupabase` | `src/lib/admission/cutoffs.js:22` | not hot in the profiled run; 'go' ports one function |
| `loadCutoffs` | `src/lib/admission/cutoffs.js:85` | not hot in the profiled run; 'go' ports one function |
| `clearCutoffCache` | `src/lib/admission/cutoffs.js:99` | not hot in the profiled run; 'go' ports one function |
| `normalizeRecord` | `src/lib/admission/cutoffs.js:104` | not hot in the profiled run; 'go' ports one function |

Measured with `rust-anything report` on x86_64, 8 cores, Windows: `diff` replays every recorded case, `bench` times them on both sides as callers call them. Reproduce: `rust-anything diff` and `rust-anything bench` in the crate folder.
