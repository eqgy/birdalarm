# Roadmap

Warble Awake is a nicer alarm clock that's also something to share: everyone in a region wakes to the same bird each day, and you learn a little about each one along the way. It's mainly for family and friends on TestFlight. A public App Store release may come later. Words used here are defined in [GLOSSARY.md](GLOSSARY.md).

## Rules for every change

- **All key features stay free.** No ads, no subscriptions, no account, nothing collected. Paid packs are an idea for much later. Bird data carries a pack tag so packs can be added without reworking it.
- **Avoid servers wherever possible.** Data lives on the phone. Apple services people already have (iCloud, the share menu) are fine.
- **Songs come from xeno-canto or Wikimedia Commons only,** licensed CC0, CC BY or CC BY-SA, and credited.
- **Anything that changes your bird warns you first,** for example "Your family will hear a different bird." That covers changing region and using a favorite as your alarm.

## v1: done

The current TestFlight build. It covers multiple alarms with snooze, the bird of the day, bird pages, the Birds screen, the Lock Screen and Home Screen widgets, and a Live Activity while snoozing.

## v1.1: quick wins

1. **Photo crops.** *(Done.)* Every photo has a point marking where the bird is (`focusX` and `focusY` in `app/src/data/photos.json`), so crops keep its head in view. Every crop, in the app and both widgets, puts that point centred across and 38% of the way down the frame, as near as the photo allows. Change those two numbers to adjust one bird, then run `python pipeline/make_widget_photos.py`.
2. **56 more North American birds.** *(56 added. Five more are written up in `pipeline/pending-birds.json` but have no recording with an open license on xeno-canto or Wikimedia Commons yet: Varied Thrush, California Scrub Jay, Red-tailed Hawk, White-winged Dove and Cactus Wren. Move one into `app/src/data/birds.json` once a CC0, CC BY or CC BY-SA recording turns up.)* The 50 already picked, plus 6 night birds: Common Nighthawk, Chuck-will's-widow, Barn Owl, Northern Saw-whet Owl, Western Screech Owl and Common Poorwill. A few of the newest recordings are calls rather than songs (the owls, Canyon Wren) or were made outside the US (Olive-sided Flycatcher), because those were the only open-licensed ones.
3. **Gentle start.** *(Done.)* Every song starts at about 15% volume and reaches full volume after 20 seconds. Always on. The fade is built into the song files, because AlarmKit can't fade the volume. On Android the app does the fade itself: from about 2% to full over 45 seconds, rising evenly in loudness.
4. **Region on first launch.** *(Done.)* Detect the region and ask the user to confirm it. It's now the last of four first-open pages, after alarm time, snooze length and lettering.
5. **Show the bird when the alarm rings.** *(Name as title and photo in the ringing Live Activity done. After Stop is done on Android; on iPhone it isn't written yet, and needs a test build.)* Unless guess mode is on, the alarm's title is the bird's name instead of "Good morning". After Stop, a Live Activity shows the bird's photo for a couple of minutes, if iOS allows the app to start one without a server. The first step is a test build to find out whether that works and how big a photo a Live Activity can show.
6. **Overnight Live Activity.** It starts just under 8 hours before the next alarm (Apple's limit) and simply says a new bird is coming in the morning, then hands over to the alarm. No countdown or ticking clock: that feels stressful at bedtime.
7. **Favorites.** *(Done.)* Mark birds you love. Any alarm can use one of them instead of the bird of the day, after a warning that your family will hear a different bird.
8. **Share card.** *(Done: a picture of the bird with a message saying how many times you snoozed. The guess-mode part waits for guess mode.)* A share button opens the iPhone share menu with a small card showing today's bird and how many times you snoozed ("Woke to a Wood Thrush · snoozed twice"). Wordle-style, for the family chat. In guess mode, the card also shows whether you guessed it.

## Android

*(The alarm is written in Kotlin and works on an Android emulator: it rings on a locked screen, snoozes and survives a restart. It still needs a real phone; see `HOW-TO-ANDROID.md`.)* Android has the home screen widget too, in three looks, and shows the bird after Stop. It has no lock screen widgets. A Google Play developer account ($25, paid once) is only needed to list it in the store.

## v1.2: learning

9. **Journal on the Birds screen.** *(Done.)*
   - Birds you haven't met show as silhouettes, with their names. Their pages still open.
   - A bird is met when its alarm goes off, counted once a day.
   - The top reads "Met n of N", where N is the birds that can still wake you plus any already met.
   - The journal starts empty.
10. **Inactive birds.** *(Done.)* Hold a tile for 3 seconds. It fills while you hold, then fades with an "Inactive" label and an undo message. VoiceOver users get the same thing as an action.
11. **iCloud sync** for the journal and stars, using Apple's key-value store. No server.
12. **Weekly recap,** *(Done: it appears on the Birds page from Sunday 5 pm through Monday.)* the main quiz, on Sunday evening. Type the names of the birds that woke you that week. If fewer than 3 did, it fills in with birds you met earlier. Suggestions come from the whole library after 2 letters. Small spelling mistakes are fine, and naming the right family gets a hint and one more try.
13. **Practice.** *(Done.)* Rounds of 10 songs, only from birds you've met.
14. **Stars:** *(Done.)* none, bronze, silver, gold. Bronze for a right answer anywhere, silver for 3 right in practice or recaps, gold for a right first try in a morning guess on a later morning (so gold needs guess mode). Never lost. Shown on each tile and on the bird's page, with a gold count at the top of Birds.

## v1.3: modes

15. **Guess mode,** *(Done in the app and alarm; the widget change needs checking on a phone.)* off by default. When it's on, the widget, alarm, snooze screen and Today page hide the bird until you guess it or tap "Show me". If you never open the app, the widget shows the bird at sunset.
16. **Night mode.** *(Done.)* Alarms set between 9 pm and 4 am play a night bird, such as an owl or nightjar. Everyone gets the same one that night.
17. **Bedtime chirp,** off by default. A quiet notification with a soft bird call at a bedtime you set.

## Later, no date

- **Stamp map** (a friend's idea): a map you fill with the bird stamps you've collected. Still to work out: whether a stamp goes where that bird lives or where you were when you met it. The second would need your location, kept on the phone.
- Family tree: *(Done.)* a page, reached from Birds, showing how closely related the birds are.
- App Store decision, after family use.
- More birds, 40 to 60 at a time. Europe stays at its 14 birds.
- Paid packs: birds from other regions or curated themes, one-time purchases only. Only after a public release.
