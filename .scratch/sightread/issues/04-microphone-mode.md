# 04: Microphone pitch-detection mode

**What to build:** Mic input mode for a real piano/keyboard: permission request on start, live staff + "heard: X" readout, pitch detection (autocorrelation with RMS/flatness/clarity gates scaled by the sensitivity setting, multi-vote confirmation), correct pitch advances with feedback, wrong pitch nudges with a Try counter until correct or Skip. Denied/unavailable permission shows a friendly glass alert with one-tap switch to Tap mode. Collapsed-by-default diagnostics disclosure.

**Blocked by:** 02: Tap-to-Choose session loop through to Summary.

**Status:** done

- [x] Fake-device browser test reaches listening state; permission-denied path offers Tap fallback
- [x] Vote/gate logic unit-tested with synthetic frames (steady pitch accepted, noise/jitter rejected)
- [x] Sensitivity slider changes acceptance strictness as labelled (Strict→Sensitive)
- [x] Mic stream stops on exit/complete and on visibility hidden; no stuck mic indicator
