# Remodel Studio AR

An augmented reality remodeling app for retail customers and builders. Point an iPhone at a kitchen or bathroom, swipe through real products (cabinets, granite and quartz countertops, tile, flooring, vanities, tubs, toilets, mirrors), see them in the room, open cabinet doors to see what's inside, measure the space and get an estimate.

**Live demo:** https://blevon-ajay.github.io/remodelling-ar/ (open in Safari on iPhone)

This repository holds the **pitch demo**: a single-page web app that runs in Safari on iPhone and can be added to the Home Screen like an app.

## What the demo does

| Feature | How it works |
| --- | --- |
| Kitchen and Bathroom tabs | Full 3D rooms built in Three.js, with Wardrobe, Garage and Flooring tabs marked as next |
| Swipe to choose | Swipe the bottom carousel to change the style, color, finish or product, and the room updates live |
| Open doors and drawers | Tap any door or drawer to see the plates, pots, cutlery, towels and toiletries inside |
| Measure | Shows dimension lines in feet and inches or in meters |
| Estimate | Sample material quantities and prices, with a copyable summary |
| Camera | Live camera or photo. Drag 4 corners onto a floor, counter or wall to paint the chosen finish on it in perspective, keeping the room's real shading |
| View in your room | Exports the designed room as a 3D model and opens it in Apple AR Quick Look (iPhone/iPad) or WebXR (Android) at real-world scale |

Finishes are generated procedurally, and the prices are samples for demonstration only.

## Run it

Open `index.html` from any HTTPS host. The camera and AR need HTTPS, so GitHub Pages works:

1. Settings → Pages → Source: *Deploy from a branch*, Branch: `main`, folder `/ (root)`.
2. Open `https://<user>.github.io/remodelling-ar/` in Safari on iPhone.
3. Tap Share → **Add to Home Screen** to use it like an app.

## Where the full product goes next (native iOS)

The fully automatic experience needs a native app. In it, the existing cabinets and floors are recognized and replaced live as you walk around.

- **Swift + ARKit + RealityKit**, using **RoomPlan** with LiDAR to scan walls, floors and existing cabinets with real dimensions
- **Scene segmentation** (Core ML) to mask floors, counters, walls and cabinet fronts, and swap their materials live with real lighting
- **USDZ product catalog** with openable doors and interiors, served from a small backend with prices and lead and quote capture
- Android (ARCore) after the iOS launch

Roadmap: Kitchen → Bathroom → Flooring → Wardrobe interiors → Garage storage, plus an "Advanced" kitchen section (pull-outs, lift-up doors, toe-kick and hidden drawers) for premium customers.
