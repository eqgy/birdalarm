# Putting Aubade on an Android phone

No Mac, Apple account or fee is needed. You get a link; opening it on the phone installs the app.

## Make the app

You need [Node.js](https://nodejs.org) and a free [Expo](https://expo.dev) account with access to this project. The project belongs to one Expo account, so either use that one or have its owner invite you (expo.dev → the project → Members).

```
npm install -g eas-cli
cd app
npm install
eas login
eas build --platform android --profile preview
```

If it asks to generate a new Android keystore, say yes. After about 15 minutes it prints a link.

## Install it

1. Open the link on the Android phone and tap **Install**.
2. The first time, Android asks you to allow installing apps from your browser. Allow it.
3. Open Aubade and allow notifications. Without them the alarm can't show itself.

Send the same link to family. Google Play ($25, once) is only needed if you want it listed in the store.

## Check on a real phone

Set an alarm a few minutes ahead each time.

- [ ] It rings with the screen off and the phone locked, and the bird screen appears.
- [ ] It rings after you swipe the app closed.
- [ ] It rings with the phone on silent (it uses the alarm volume).
- [ ] **Snooze** brings it back after the snooze time.
- [ ] A volume button snoozes it (with "stop snoozes too" on).
- [ ] **I'm up** turns it off and opens the app.
- [ ] It still rings after you restart the phone without opening the app.
- [ ] It rings overnight. Some makers (Xiaomi, Huawei, OnePlus) stop apps to save battery. If it doesn't ring, set Aubade's battery use to "Unrestricted" in the phone's settings.

## What Android doesn't have yet

The home screen and lock screen widgets are written for iPhone only.

## Building on your own computer

With Android Studio installed:

```
cd app
npx expo run:android --variant release
```

On Windows this can fail with `ninja: error: mkdir(...)` because file paths get too long. Copy the project somewhere with a very short path first, or just use the `eas build` command above, which builds online.
