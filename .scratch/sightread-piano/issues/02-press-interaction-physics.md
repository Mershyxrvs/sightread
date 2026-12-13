# 02: Press-down interaction and key-dip physics

**What to build:** Physical key behaviour: pointer-down triggers sound + judgement instantly, keys dip while pressed and spring back on release/cancel/leave, first-key-only judging (dragging/glissando never judges extra keys), and computer-keyboard presses driving the same dip + judgement.

**Blocked by:** 01: Piano geometry and visual construction.

**Status:** done

- [x] Pointer-down (mouse/touch) judges immediately; no click delay; no double-judge from click follow-up
- [x] Dip animation on pointer, touch, and keyboard input; releases cleanly on up/cancel/leave
- [x] Drag across keys judges only the first key; keyboard-only session completion verified in browser test
- [x] Reduced-motion disables dip animation without changing judgement
