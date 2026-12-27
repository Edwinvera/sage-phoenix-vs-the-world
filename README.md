# Sage & Phoenix vs. The World

A 3D platform fighter spun off from *Sage & Phoenix vs. Uncle Poop*, with rounded, toy-like Wii-style graphics.
**Right now you can fight:** the computer (Easy, Medium or Hard), a friend on the same keyboard, or a practice pal who stands still. Three lives each.

## How to play
Double-click `index.html`. It takes a few seconds to sculpt everything.
Hits raise your %. The higher it is, the farther you fly. Knock the other kid off the screen to take a life.

| | 1 player | Player 1 | Player 2 |
|---|---|---|---|
| Move, jump, duck | Arrows or WASD (Space jumps too) | WASD | Arrows |
| Attack | J | F | J |
| Special | K | G | K |
| Shield | L | H | L |
| Grab (shield + attack) | L + J | H + F | L + J |

- **Attack** alone is a combo: tap it 3 times. Hold left/right, up or down for a different move, and keep holding attack to charge it.
- **In the air** there are 4 more: no direction, sideways, up, and down (it spikes!).
- **Jump again** in the air. Tap for a short hop. Phoenix hovers if you keep holding jump after his second jump.
- **Shield** blocks, but shrinks. If it breaks, you're dizzy. Shield + left/right rolls, + down dodges. In the air it's an air dodge.
- **Down** drops through platforms and falls faster. **Fall next to an edge** to grab it, then press up to climb.
- **Grab** goes right through shields. Then press a direction to throw, or attack to tickle. Grabbed? Mash buttons to get out.

| Special + | Sage | Phoenix | Uncle Poop |
|---|---|---|---|
| nothing | **Glue Bomb** arcs through the air | **Arcane Bolt** flies straight | **Burrito** wraps you up. Wiggle to get out! |
| left/right | **Cartwheel** charges forward | **Arcane Whip** reaches far and yanks them in | **Knuckle Sandwich** is a big charging punch |
| up | **Glitter Rocket** shoots up | **Portal** goes any way you hold (up if you hold nothing else) | **Fart Rocket** blasts off and hurts anyone below |
| down | **Glue Trap** waits on the floor to stick someone | **Mirror** sends hits, bombs and bolts right back | **Egg Crack** swaps their left and right |

| Special + | Poopiest | Pooperton |
|---|---|---|
| nothing | **Corn Throw** flies straight and fast | **Corn Lob** rains three cobs |
| left/right | **Belly Slide** flattens whoever's ahead | **Cane Poke** has the longest reach of the brothers |
| up | **Stink Geyser** launches off a stinky blast | **Top Hat Copter** floats up slowly. Steer it! |
| down | **Stink Slam** leaps, crashes, and sends a wave each way. Jump it! | **Bounce Barrage** is three big hops. Steer them! |

| Special + | Redy |
|---|---|
| nothing | **Rainbow Bomb** bursts into a small forcefield. It hurts you as long as you stand in it |
| left/right | **Slingshot** stretches back like a rubber band, then snaps forward |
| up | **Puff Up** swells like a balloon and drifts up. Steer it! |
| down | **Squish Shield** goes flat, and your own hit bounces back at you |

| Special + | Baby Bear | Uncle Ed (secret) |
|---|---|---|
| nothing | **Honey Blob** sticks to your feet: half speed for 2.5 seconds | **Soap Throw** lands, then keeps sliding |
| left/right | **Tumble Roll** curls into a ball | **Blender Dash** winds up, then charges |
| up | **Bee Lift**: four bees carry him. Steer them! | **Swirling Portal** goes any way you hold, and hurts anyone he leaves behind |
| down | **Plant a Flower** springs rivals into the air. Baby Bear can jump on it to bounce | **Sneaky Swap** trades places with his rival. Shields stop it, and it needs 5 seconds to recharge |

| Special + | Otis | Daisy |
|---|---|---|
| nothing | **Bark** hits with a short sound wave that leaves you seeing stars for a moment | **Howl Wave** travels far and gets bigger as it goes |
| left/right | **Charging Tackle** can't be stopped by small hits | **Lick Chase** gallops tongue first. You can turn around mid-chase! |
| up | **Super Leap** is one huge jump | **Ear Copter** spins those ears and floats up. Steer it! |
| down | **Big Lick** hits up close and heals Otis a little | **Dig and Pop Up** tunnels where nobody can hit you. Steer the lump of dirt! |

Up + special saves you when you fall, but then you can't do anything until you land or grab an edge.

- **Esc** or **P** pauses, **R** resets practice, **M** is sound. Drag to look around, scroll to zoom, double-click to reset.

## The stages
| Stage | What to watch for |
|---|---|
| Coachwood | Nothing moves. A good place to learn |
| Uncle Poop's Bathroom | You're on planks across a giant bathtub. The two bars of soap slide back and forth |
| Twisted Sewer | The pipes go up and down. When a grate bubbles, get off it: slime is about to launch you! |
| Uncle Ed's House (secret) | You're on his dining table during a storm. The chandelier swings. It unlocks along with Uncle Ed |

## Items
They drop from above, 2 at most. Touch one to pick it up. The **Items** button in the menu turns them off.
| Item | What it does |
|---|---|
| Soap | Attack to throw it. It hits hard and slides along the floor |
| Corn | Attack to pop kernels at them, 6 per cob |
| Burrito | You eat it right away and heal 15% |

A big hit makes you drop what you're holding. Up and down attacks still work while you hold something.

## The files
| File | What's in it |
|---|---|
| `fight.js` | **The rules.** Every speed, damage and launch number is at the top. Change them to change how it feels. |
| `sculpt.js` | The virtual clay: melts simple shapes into smooth ones |
| `puppet.js` | Materials, the skeleton, elbows and knees, swinging hair and capes |
| `poses.js` | How the kids stand, run and attack. **Edit this to change a move.** |
| `kids.js` | What Sage and Phoenix look like: colors, hair, faces, clothes |
| `poops.js` | What Uncle Poop, Poopiest and Pooperton look like, plus burritos, eggs and corn |
| `redy.js` | What Redy looks like, her squash and stretch, plus rainbow bombs and forcefields |
| `bear.js` | What Baby Bear looks like, plus honey, bees and flowers |
| `ed.js` | What Uncle Ed looks like, plus soap and the blender |
| `dogs.js` | What Otis and Daisy look like, their four-legged skeleton, and all their dog poses |
| `effects.js` | Glitter, glue and magic |
| `coachwood.js` | The first stage |
| `stages.js` | The other stages: the bathroom, the sewer and Uncle Ed's house |
| `items.js` | What soap, corn and burritos look like |
| `brain.js` | The computer opponent. It only gets to press buttons, like you. |
| `sounds.js` | Sound effects, made with code |
| `main.js` | Lights, camera, controls, menu and the game loop |
| `tests/fight.test.js` | Checks the rules, and has robots play 200 matches. Run `node world/tests/fight.test.js` |
| `tests/computer.test.js` | Checks the computer opponent, and that every pair of fighters is a fair match. Run `node world/tests/computer.test.js` (add `1 3` for part 1 of 3, to run parts at the same time) |
| `lib/three.bundle.js` | Three.js 0.180.0, the 3D library (MIT license, in `lib/`) |

Every character and place is made in code. There are no model or image files.

## The plan
- [x] Look test: Sage and Phoenix on Coachwood
- [x] Core fight: movement, damage %, knockback, knockouts, and 2 players on one keyboard
- [x] First real game: all 4 specials each, grabs, and a computer opponent
- [x] Full roster: Uncle Poop, Otis, Daisy, Poopiest, Pooperton, Redy, Baby Bear, and Uncle Ed (secret)
- [x] Stages and items
- [ ] Arcade mode: story, final boss and unlocks
- [ ] Polish: menus, music, gamepads and balance

## The roster
| Fighter | Style | None | Left/right | Up | Down | Built |
|---|---|---|---|---|---|---|
| Sage | Quick gymnast | Glue Bomb | Cartwheel | Glitter Rocket | Glue Trap | Yes |
| Phoenix | Floaty wizard | Arcane Bolt | Arcane Whip | Portal | Mirror | Yes |
| Uncle Poop | Heavy and slow, hits hard | Burrito | Knuckle Sandwich | Fart Rocket | Egg Crack | Yes |
| Poopiest | Heaviest and slowest, rules the floor. Gold crown | Corn throw | Belly slide | Stink geyser | Stink Slam | Yes |
| Pooperton | Bouncy and fancy. Top hat | Corn lob | Cane poke | Top hat copter | Bounce Barrage | Yes |
| Redy | Small, light and stretchy. Hard to hit, easy to launch | Rainbow Bomb | Slingshot | Puff Up | Squish Shield | Yes |
| Baby Bear | Smallest and lightest, flies far when hit | Honey blob | Tumble roll | Bee lift | Plant a flower | Yes |
| Uncle Ed (secret) | Tricky all-rounder | Soap throw | Blender dash | Swirling portal | Sneaky swap | Yes |
| Otis | Big and fast, on four legs | Bark | Charging tackle | Super leap | Big lick | Yes |
| Daisy | Fastest and light, on four legs | Howl wave | Lick chase | Ear copter | Dig and pop up | Yes |

Uncle Ed will unlock by beating Arcade mode. Until that exists there's a secret code (**spoiler!**): type `soap` on the menu, or tap the title 7 times. He and his house stay unlocked on that computer.
