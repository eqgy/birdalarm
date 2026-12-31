# Putting Warble Awake on an Android phone

No Mac, Apple account or fee is needed. You get a link; opening it on the phone installs the app.

## Make the app

You need [Node.js](https://nodejs.org) and a free [Expo](https://expo.dev) account.

```
npm install -g eas-cli
eas login
cd app
npm install
node scripts/build-android.js
```

The last command builds from your own Expo account. (The `app.json` in this repo points at the iPhone builds' project, which only its owner can use; the script works around that and puts the file back afterward.)

If it asks to generate a new Android keystore, say yes. When the build finishes, anywhere from 15 minutes to a couple of hours on the free plan, you get a link.

## Install it

1. Open the link on the Android phone and tap **Install**.
2. The first time, Android asks you to allow installing apps from your browser. Allow it.
3. Open Warble Awake and allow notifications. Without them the alarm can't show itself.

Send the same link to family. Google Play ($25, once) is only needed if you want it listed in the store.

## Check on a real phone

Set an alarm a few minutes ahead each time.

- [ ] It rings with the screen off and the phone locked, and the bird screen appears.
- [ ] It rings after you swipe the app closed.
- [ ] It rings with the phone on silent (it uses the alarm volume).
- [ ] **Snooze** brings it back after the snooze time.
- [ ] A volume button snoozes it (with "stop snoozes too" on).
- [ ] **I'm up** turns it off and opens the app.
- [ ] It starts barely audible and takes about 45 seconds to reach full alarm volume.
- [ ] The notification always has a **Stop** button, and it works.
- [ ] With the screen off or another app open, a volume button stops it, and so does the power button.
- [ ] Turn off full-screen alerts (Settings › Apps › Warble Awake › Notifications, or "Full screen intents" on Android 14): it still rings, the screen turns on, and volume, power and Stop all stop it. The Alarms page shows a red warning.
- [ ] Turn off notifications: the Alarms page shows the warning, and its button opens the right settings page.
- [ ] Leave it ringing: it stops by itself after 5 minutes and leaves a quiet "stopped by itself" note.
- [ ] It still rings after you restart the phone without opening the app.
- [ ] It rings overnight. Some makers (Xiaomi, Huawei, OnePlus) stop apps to save battery. If it doesn't ring, set Warble Awake's battery use to "Unrestricted" in the phone's settings.

## Widgets, and the bird after Stop

**Widgets.** Hold an empty spot on the home screen, tap **Widgets**, then **Warble Awake**. There are three looks of the same widget: a full photo, a print taped to paper, and a postage stamp. Android phones have no lock screen widgets, so those are on iPhone only.

**After Stop,** the bird that woke you stays on the lock screen for two minutes, without a sound. In guess mode nothing is shown.

## Building on your own computer

With Android Studio installed:

```
cd app
npx expo run:android --variant release
```

On Windows this can fail with `ninja: error: mkdir(...)` because file paths get too long. Copy the project somewhere with a very short path first, or just use the `eas build` command above, which builds online.
