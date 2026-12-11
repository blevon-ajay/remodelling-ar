# Remodel Studio for iPhone (Expo)

A native iPhone version of the Remodel Studio pitch demo. It runs in **Expo Go**, so you do not need
an Apple Developer account, a Mac or Xcode.

- Kitchen and Bathroom tabs, with Wardrobe, Garage and Flooring shown as "Next".
- Swipe cards for cabinets, countertops, backsplash, hardware, flooring and wall colour; vanities,
  vanity tops, mirrors, tubs, toilets and wall tile. Colour dots for cabinets, mirror frames and tubs.
- The live 3D room: drag to look around, pinch to zoom, tap any door or drawer to open it,
  **Open all**, **Measure** (ft or m) and **Estimate** (with Share).
- **Camera** mode: take a photo with the native camera, pick one from Photos, try the live camera,
  or use the sample room. Drag the four corners onto the floor, counter or wall and swipe finishes;
  hold **Before** to compare, and use − / + to change the pattern size.
- **View in your room** opens the same design in Safari, where AR Quick Look stands it in your room.

## Open it on your iPhone

1. On the iPhone, install **Expo Go** from the App Store.
2. On any computer (Windows, Mac or Linux) with [Node.js](https://nodejs.org) 20 or newer:
   ```bash
   git clone https://github.com/blevon-ajay/remodelling-ar.git
   cd remodelling-ar/mobile
   npm install
   npx expo start --tunnel
   ```
   The first `--tunnel` run asks to install `@expo/ngrok`; answer yes. If the phone and computer are on
   the same Wi-Fi you can leave out `--tunnel`.
3. Scan the QR code in the terminal with the iPhone **Camera** app and tap the banner. It opens in Expo Go.
   Keep the terminal running while you use the app.

### A link that works without your computer (EAS Update)

With a free Expo account you can publish the app once and open it any time:

```bash
npx eas-cli@latest login
npm run publish:expo
```

The project is already linked to `@coolajaybg299/remodel-studio`. In Expo Go, sign in with that Expo account and
tap **remodel-studio** under Projects, or open the update link that `publish:expo` prints.
`runtimeVersion` uses the `sdkVersion` policy (`exposdk:58.0.0`) because Expo Go only loads updates with that runtime.

## How it is built

- `App.tsx` and `src/components/` are the native UI (React Native, TypeScript): header, room tabs, part chips,
  the swipe carousel with haptics, colour dots, the estimate sheet and the native camera.
- `src/engine/` holds the 3D room. It is the **same Three.js engine as the web demo** (`../index.html`), running
  inside a WebView, with Three.js inlined so it needs no CDN. The native UI sends it small commands
  (`choose`, `part`, `room`, `photo`, …) and it reports its state back. See `scripts/engine-bridge.js`.
- `src/catalog/catalog.generated.ts` and `assets/thumbs/` are made from the web demo's catalog.

After changing `../index.html`, regenerate both:

```bash
npm run build:engine     # rebuild src/engine/engineHtml.ts
npm run build:catalog    # re-export the catalog and swatch images (needs Playwright)
```

## What needs a development build later

Expo Go can only run the native modules Expo ships inside it. These pitch features need a
**development build** (`eas build --profile development`, which needs an Apple Developer account,
or a Mac with Xcode for your own phone):

| Feature | Why |
| --- | --- |
| True in-app AR (ARKit plane detection, anchoring cabinets to your real floor) | needs ARKit or ViroReact native modules |
| LiDAR room scanning (RoomPlan) for real measurements | needs Apple's RoomPlan native module |
| Surface detection that finds floors and counters automatically | needs an on-device segmentation model (Core ML / Vision) |
| AR Quick Look inside the app instead of handing off to Safari | needs a small native Quick Look module |

Until then, the app uses photo painting with draggable corners, and hands AR off to Safari.
