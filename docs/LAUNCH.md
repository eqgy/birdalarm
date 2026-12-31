# Launch: done and left

Show HN on **Mon 5 Jan**, Product Hunt on **Tue 6 Jan**. Written 19 Dec, so 17 days out.
Art packs can come after.

## Done (on branches, none merged to main yet)

| Branch | What |
|---|---|
| `fix/android-alarm-safety` | Android warns when notifications or full-screen alerts are off, and links to the setting. EAS build finished; APK waiting for a real-phone test. |
| `fix/photo-crops` | Bird photos crop around the bird's head, including widget photos. |
| `ui/size-card` | The size card with bird silhouettes. |
| `ui/setup-flow` | First-open setup: full-screen steps with a tape progress bar, steady page changes, NEXT raised. |
| `ui/dec19` | "Side button does: Snooze / Stop", a roomier Today page at large text (credit behind "i", heart and share by Play, smaller stamp), honest empty Alarms page. |
| `feature/timers` | Timers page, AlarmKit countdown with Lock Screen layouts on iPhone, countdown notification on Android, timer on the iPhone widget. |
| `logo-footer-dropin` | Logo without the hub, night hands, hands drift on scroll, footer on a paper scrap, Alarms day and night lines. |
| `docs/launch-checks` | This file, the license check and the accessibility audit. |

The first three meet in `preview/round-1`, and from there each of `ui/setup-flow` → `ui/dec19` →
`feature/timers` → `docs/launch-checks` builds on the one before, so merging `docs/launch-checks`
brings all of them. `logo-footer-dropin` comes off main separately.

## Left, must do before 5 Jan

1. **Pick the variants, delete the rest.** Setup look, NEXT position, side-button look, Today
   icons, credit, stamp, empty state, timers look, Lock Screen layout, footer scrap, night hands.
   My picks are the current defaults, except the footer (I'd take the kraft scrap, `?scrap=2`,
   and cream night hands, `?hands=2`). Then strip the `?param` comparisons.
2. **Merge everything into main**, then fix conflicts between `logo-footer-dropin` and the
   Alarms page changes in `ui/dec19` (both touch `alarms.tsx`).
3. **Test on real phones** (your call to start each build):
   - Android: the alarm-safety APK that's already built, then one build with everything merged.
   - iPhone: a TestFlight build with timers. The AlarmKit timer, its three Lock Screen layouts and
     the widget countdown have never run on a phone.
4. **How do HN readers install it?** This decides the most:
   - **iPhone:** a public TestFlight link needs Apple's beta review (usually a day or two). The
     App Store needs full review plus a privacy policy URL and the privacy label ("no data
     collected").
   - **Android:** a **new personal Google Play account has to run a closed test with 12 testers
     for 14 days** before it can go public. To be in the store by 5 Jan that test must start by
     about 22 Dec. Otherwise, offer the APK from a GitHub release for launch day and say Play is
     coming.
5. **License fixes** (see `LICENSE-CHECK.md`): say photos are cropped, link the licenses, add
   "via Wikimedia Commons" to the share card. Small text changes.
6. **Promo images** for HN and Product Hunt: use the promo-safe birds in `LICENSE-CHECK.md`
   (Horned Lark, White-eyed Vireo, Northern Bobwhite, Painted Bunting), or credit any CC BY-SA
   bird in the post.
7. **Product Hunt page:** name, tagline, 3–5 gallery images, a short video or GIF, the maker's
   first comment. Schedule it ahead of 6 Jan.
8. **Show HN post:** title ("Show HN: Warble Awake – an alarm clock that wakes you with a
   different real bird each day"), a few lines on offline/no accounts/open source, the repo link.
   README should open with screenshots and how to install.

## Left, should do

- VoiceOver and TalkBack pass on a real phone (`ACCESSIBILITY.md`).
- Check each bird's accent colour for contrast.
- A plain-lettering switch.
- Remove the `dawn-chorus-android-build` worktree after the APK test.
- The web dev warning about `collapsable` (a library's, dev only; harmless for users).

## Can wait

- Art packs.
- Flash alarm option, iPhone volume ramp (AlarmKit doesn't allow it).
- Android Lock Screen widget (Android has none).
