# Accessibility: what exists

Checked in the code on 19 Dec 2026 (branch `docs/launch-checks`, which has everything up to the
timers work). "iPhone" means the alarm as AlarmKit shows it; "Android" means our own ringing
screen (`RingingActivity.kt`) and service (`RingingService.kt`).

| Feature | iPhone | Android | Notes |
|---|---|---|---|
| Vibrate when ringing | ✅ system | ✅ | Android vibrates in `RingingService.vibrate()`. AlarmKit vibrates per the phone's Sounds & Haptics settings; the app can't change it. No "vibrate only" option for silent alarms. |
| Flash when ringing | ❌ | ❌ | Nothing flashes the camera light or screen. iPhone's own Settings > Accessibility > Audio/Visual > LED Flash for Alerts may cover it; not tested with AlarmKit. **Gap** for Deaf and hard-of-hearing users. |
| Bird name on screen | ✅ | ✅ | The alarm's title is the bird's name ("Who is this?" in guess mode). Android shows it at 30sp under a 240dp photo with a description for TalkBack. |
| Volume ramp | ❌ | ✅ | Android starts at -36 dB and rises evenly to full over 45 s. AlarmKit has no ramp: it plays at the alarm volume straight away. |
| Volume cap | ➖ | ➖ | Both play at the phone's alarm volume, and recordings are loudness-normalized, so no bird is much louder than another. There's no in-app cap. |
| Big Stop / Snooze | ✅ system | ✅ | Android buttons are full width, 64dp tall, 20sp text. On Android, volume and power also turn it off. iPhone uses Apple's own large buttons. |
| Screen reader labels | 🟡 | 🟡 | 75 `accessibilityLabel`s and 54 roles across 26 files: tapes, tabs, icons, the "i" credit, Play, heart, share and the side-button chips are labelled. Not yet run start to finish with VoiceOver or TalkBack. Decorative collage letters are hidden. |
| Larger text | ✅ | ✅ | Text follows the system size, capped per element (72 places) so layouts hold. Checked at 1.6× on a small phone in the web preview (Today page reworked for it on Dec 19). The ringing screen on Android uses sp, so it scales. |
| Reduce Motion | ✅ | ✅ | Honoured by the setup flow and first-open pages, the Today page, the family tree and the range map, plus the logo drop-in and its rays and hands (on `logo-footer-dropin`). |
| Contrast | ✅ text / 🟡 accents | same | Body text: 15:1 (ink) and 5.8:1 (grey ink) by day, 14.5:1 and 7.4:1 at night: all pass WCAG AA. Handwritten lines use each bird's accent colour, which changes daily and isn't checked. No high-contrast setting. |
| Plainer font | ❌ | ❌ | No setting. Labels and body text are a plain sans (Plex), but notes and footer lines are handwritten (Caveat), which some people with dyslexia or low vision find hard. |

## Gaps worth closing, in order

1. **Run VoiceOver and TalkBack through setup, Alarms and Today** on a real phone. Labels exist but the order and grouping haven't been heard.
2. **Check accent colours** against paper for all 125 birds (a script, like the one above for ink); darken any under 4.5:1 for small handwritten text.
3. **A "plain lettering" switch** in Settings that swaps the handwritten font for the sans. There's already a lettering choice in setup, so this may slot in there.
4. **Flash:** test whether iPhone's LED Flash for Alerts fires for AlarmKit alarms; on Android, add a camera-flash or screen-pulse option to the ringing service.
5. **iPhone ramp:** not possible with AlarmKit today. Say so in the FAQ rather than promise it.
