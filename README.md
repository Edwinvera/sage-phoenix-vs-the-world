# Sage & Phoenix vs. The World

A 3D platform fighter spun off from *Sage & Phoenix vs. Uncle Poop*, with rounded, toy-like Wii-style graphics.
**Right now this is only the look test:** Sage and Phoenix can stand, run and do one attack each. There's no fighting yet.

## How to try it
Double-click `index.html`. It takes a few seconds to sculpt everything.

| Key | Action |
|---|---|
| ← → or A / D | Run |
| J or Space | Attack (Sage: Glue Bomb, Phoenix: Arcane Bolt) |
| S, or 1 / 2 | Switch hero |
| C | Close-up / fight view |
| G | Graphics Auto / High / Low. Auto lowers the detail by itself if your computer can't keep up. |
| Drag, scroll | Look around, zoom |

There are on-screen buttons for phones and tablets.

## The files
| File | What's in it |
|---|---|
| `sculpt.js` | The virtual clay: melts simple shapes into smooth ones |
| `puppet.js` | Materials, the skeleton, elbows and knees, swinging hair and capes |
| `poses.js` | How the kids stand, run and attack. **Edit this to change a move.** |
| `kids.js` | What Sage and Phoenix look like: colors, hair, faces, clothes |
| `effects.js` | Glitter, glue and magic |
| `coachwood.js` | The first stage |
| `main.js` | Lights, camera, controls and the game loop |
| `lib/three.bundle.js` | Three.js 0.180.0, the 3D library (MIT license, in `lib/`) |

Every character and place is made in code. There are no model or image files.

## The plan
- [x] Look test: Sage and Phoenix on Coachwood
- [ ] Core fight: movement, damage %, knockback and knockouts
- [ ] First real game: specials, a computer opponent, and 2 players
- [ ] Full roster: Uncle Poop, Otis, Daisy, Poopiest, Pooperton, Baby Bear, and Uncle Ed (secret)
- [ ] Stages and items
- [ ] Arcade mode: story, final boss and unlocks
- [ ] Polish: menus, music, gamepads and balance
