# Sage & Phoenix vs. The World

A 3D platform fighter spun off from *Sage & Phoenix vs. Uncle Poop*, with rounded, toy-like Wii-style graphics.
**Right now you can fight:** the computer (Easy, Medium or Hard), a friend on the same keyboard, or a practice pal who stands still. Three lives each.

## How to play
Double-click `index.html`. It takes a few seconds to sculpt everything.
On the showdown screen, point at a fighter to see them step up, and click to pick. Then pick the other side, choose a stage, and press **Fight!**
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

| Special + | My Beard | Bumblebee | Clean Queen (bonus) |
|---|---|---|---|
| nothing | **Face Hugger** leaps onto your face and chews. Mash buttons to shake it off! | **Eat Flakes** heals him a little, if nobody interrupts | **Soap Spray** squirts three bubbles in a fan |
| left/right | **Scuttle Snatch** runs along the floor and grabs your legs | **Fin Dash** darts forward | **Vacuum Charge** plows ahead |
| up | **Whisker Lasso** grabs you in midair | **Bubble Lift** floats up. Steer it! | **Broom Ride** flies up on a broom |
| down | **Rug Trap** lies flat and wraps up whoever's close | **Bubble Nest** waits, and traps whoever swims in. **In the Fish Tank it becomes the Whirlpool!** | **Wet Floor** leaves a puddle. Whoops! |

| Special + | Blocky | Gingy | My Butt |
|---|---|---|---|
| nothing | **Mini Block** slides along the floor | **Gumdrop** bounces once | **Butt Cannon** fires. Don't ask what |
| left/right | **Block Slide** shoves you | **Can't Catch Me!** is a very fast run | **Cheeky Charge** is slow but strong |
| up | **Stack Up** builds a tower under him | **Candy Cane Vault** pole-vaults up | **Fart Fart** is two jumps. One per fart |
| down | **Heavy Block** drops like a rock | **Cookie Crumble**: hit her now and you'll be sorry | **Butt Slam** crashes down and sends a wave each way |

Up + special saves you when you fall, but then you can't do anything until you land or grab an edge.

- **Esc** or **P** pauses, **R** resets practice, **M** is sound. Drag to look around, scroll to zoom, double-click to reset.

## The move list
Press **Moves** on the showdown screen, pick a fighter and tap a move. They'll act it out on repeat, with the buttons shown.
In the middle of a fight, pause and press **Move list** to look up you and your rival. The words are in `moves.js`.

## Final Smashes
Hitting and getting hit fills the bar under your score. When you're glowing, let go of the directions and press **special**.
Everyone's can be dodged, and a shield can take a little of it. A button under Rules turns them off.

| Fighter | Final Smash | How to survive it |
|---|---|---|
| Sage | Manipulation | Sad puppy eyes, then waterworks. Run before the crying reaches you, or you give up, get dizzy and faint |
| Phoenix | Portal Storm | Beams land one after another. Watch for the glow |
| Uncle Poop | The Big Flush | A giant toilet pulls you in. Run the other way |
| Poopiest | King Corn | The target follows you, then stops. Leave! |
| Pooperton | Hat Trick | Same, but it's a hat |
| Redy | Mega Rainbow Field | Run! |
| Baby Bear | Call the Bees! | Bees are slower than you |
| Uncle Ed | The Big Blend | A giant blender pulls you in |
| Otis | MEGA WOOF | Get above him or behind him |
| Daisy | The Zoomies | Jump over her, three times |
| My Beard | Full Beard | Hair covers the floor. Get on a platform |
| Bumblebee | Tidal Wave | Dodge right as it arrives |
| Clean Queen | Spotless! | Get behind her giant vacuum |
| Blocky | Block Party | Falling blocks. Watch for the red light |
| Gingy | Run, Run, Cookie Army | Jump over her classmates |
| My Butt | Full Moon | The target stops before it lands. Don't be there |

## The stages
Everyone has a home arena.

| Stage | What to watch for |
|---|---|
| Coachwood | Nothing moves. A good place to learn |
| Uncle Poop's Bathroom | You're on planks across a giant bathtub. The two bars of soap slide back and forth |
| Twisted Sewer | The pipes go up and down. When a grate bubbles, get off it: slime is about to launch you! |
| Uncle Ed's House (secret) | You're on his dining table during a storm. The chandelier swings. It unlocks along with Uncle Ed |
| Sage's Gym | Two swings and a balance beam |
| Phoenix's Arcane Arcade | Three floating rune rings that circle around |
| Pooperton's Ballroom | Silver trays balanced on top hats. Nothing moves, he hates surprises |
| Redy's Toy Shelf | Letter blocks, a book and a drum, at three heights |
| Honey Hollow | Baby Bear's. A leaf drifts across the top |
| Otis's Backyard | The widest floor, with a plank and a frisbee |
| Daisy's Beach | Two surfboards bob up and down |
| The Barber Shop | My Beard's. Combs, and snapping scissors that slide |
| The Fish Tank | Bumblebee's. Everyone floats! There's a pineapple house, and Bumblebee gets his Whirlpool |
| The Sparkling Laundry Room | Clean Queen's. Two laundry baskets slide on the line |
| Block World | Blocky's. Two elevators and a slider |
| Gingy's Classroom | You're on the teacher's desk. A ruler and stacks of books |
| Couch Canyon | My Butt's natural habitat |

## Items
They drop from above, 2 at most. Touch one to pick it up. The **Items** button in the menu turns them off.
| Item | What it does |
|---|---|
| Soap | Attack to throw it. It hits hard and slides along the floor |
| Corn | Attack to pop kernels at them, 6 per cob |
| Burrito | You eat it right away and heal 15% |
| Toilet Paper | Step on it and you slip, fall, and see stars for 2 seconds. Jump over it, or shove someone at it |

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
| `oddballs.js` | What My Beard, Bumblebee, Blocky and My Butt look like |
| `friends.js` | What Clean Queen and Gingy look like, plus the cleaning cupboard |
| `effects.js` | Glitter, glue and magic |
| `coachwood.js` | The first stage |
| `stages.js` | The other stages: the bathroom, the sewer and Uncle Ed's house |
| `homes.js` | Everybody's home arena, all 13 of them |
| `items.js` | What soap, corn, burritos and toilet paper look like |
| `finals.js` | The start of every Final Smash: the showing off and the danger zones. The rules are in `fight.js`, in `SMASHES` |
| `movies.js` | The little movie that plays when a Final Smash catches someone, one for each fighter. When it hurts is in `fight.js`, in `SMASH_MOVIES` |
| `brain.js` | The computer opponent. It only gets to press buttons, like you. |
| `sounds.js` | Sound effects, made with code |
| `music.js` | The band that plays the songs, the four stinky themes, and their farts |
| `songs.js` | All the other songs |
| `bored.js` | What each fighter does when you stand still for a few seconds |
| `main.js` | Lights, camera, controls and the game loop |
| `title.js` | The title screen, and getting everybody ready when you press Start |
| `online.js` | Playing with one or two friends on other computers: room codes, sending buttons back and forth, and the referee |
| `menu.js` | The showdown screen, the pause panel and the scoreboard |
| `arcade.js` | Arcade mode: the story, who you fight, saving, and an ending for everybody. All the words are at the top |
| `world.js` | The final boss's rules: his attacks, his health, and how tough each level is |
| `globe.js` | What the final boss looks like, and the Moon |
| `moves.js` | The move list: what every move is called, what it does, and the little demos |
| `pictures/` | Pictures for the cards. `tests/pictures.js` takes them again if you change how someone looks |
| `tests/fight.test.js` | Checks the rules, and has robots play 200 matches. Run `node tests/fight.test.js` |
| `tests/computer.test.js` | Checks the computer opponent, and that every pair of fighters is a fair match. Run `node tests/computer.test.js` (add `1 4` for part 1 of 4, to run parts at the same time) |
| `tests/online.test.js` | Two robot browsers play each other over a slow, fake internet. The top of the file says how to run it |
| `tests/melee.test.js` | The same with three robot browsers in one room. One of them even walks out in the middle |
| `lib/three.bundle.js` | Three.js 0.180.0, the 3D library (MIT license, in `lib/`) |
| `lib/peerjs.min.js` | PeerJS 1.5.5, which introduces two computers to each other (MIT license, in `lib/`) |

Every character and place is made in code. The only image files are the photos on the menu cards, and the game took those itself.

## The plan
- [x] Look test: Sage and Phoenix on Coachwood
- [x] Core fight: movement, damage %, knockback, knockouts, and 2 players on one keyboard
- [x] First real game: all 4 specials each, grabs, and a computer opponent
- [x] Full roster: Uncle Poop, Otis, Daisy, Poopiest, Pooperton, Redy, Baby Bear, and Uncle Ed (secret)
- [x] Stages and items
- [x] Extras: 6 more fighters, 13 home arenas, Final Smashes, toilet paper, the showdown screen and the move list
- [x] Arcade mode: story, final boss and unlocks
- [ ] Polish: music (done), idle shows (done), gamepads and balance

## Music
The songs are chiptunes, played live by the code in `music.js`. Every stage plays its owner's theme. To hear one, open the **Stage** tab and tap a stage, or look a fighter up in the **Moves** tab. Turn it off with **Music** in the Rules tab.

| Theme | Home | Sounds like |
|---|---|---|
| Something Stinks | The Bathroom (Uncle Poop) | A tuba on tiptoes |
| The Royal Flush | The Twisted Sewer (Poopiest) | A heavy royal march, but gross |
| Pardon Me, Waltz | The Ballroom (Pooperton) | A waltz with its nose in the air |
| Both Cheeks | Couch Canyon (My Butt) | Funk. The bass is farts |
| Cartwheel Queen | Sage's Gym | Bouncy, sparkly pop |
| Arcane Arcade | Phoenix's arcade | Mysterious, magical, twinkly |
| Boing! | The Toy Shelf (Redy) | Every note bounces |
| Honey Nap | Honey Hollow (Baby Bear) | A lullaby, with bees |
| Licensed to Scrub | Uncle Ed's House | Sneaky spy jazz |
| Big Dog Strut | The Backyard (Otis) | Funky and proud. Woof |
| Zoomies! | The Beach (Daisy) | Surf rock at full speed |
| Close Shave | The Barber Shop (My Beard) | A barbershop quartet that starts to crawl |
| Deep Blue Bubble | The Fish Tank (Bumblebee) | Floaty and dreamy |
| Squeaky Clean | The Laundry (Clean Queen) | Disco |
| Square One | Block World (Blocky) | Old-school 8-bit |
| Sugar Rush | The Classroom (Gingy) | Holiday bells that keep speeding up |
| The Battle of Coachwood | Coachwood | The main battle theme |
| Grumpy Planet | The Moon (The World) | The boss theme. It speeds up when he's angry |
| Pick a Side | The menus | Easygoing |
| You Did It! | When you win | A celebration |

Changed a song? Run `node tests/music.test.js` to check that every bar adds up.

## Arcade mode
Uncle Ed spilled his Grumpy Smoothie on the whole World. Pick a fighter, win 6 fights to cheer everybody up, then climb to the Moon for the final boss. Lose, and you can try again as often as you like: whoever beat you starts the next try a bit worn out. Your spot is saved on that computer.

**The World** can't be launched, grabbed or glued. He has a grumpiness bar instead. He always warns you first, and hits count for 1.5x while he's dizzy:
| Attack | The warning | What to do |
|---|---|---|
| Roll | Spins on the spot at the edge | Jump over him, or shield |
| Slam | Floats over your head, red ring on the floor | Run, then jump the wave |
| Meteors | A red ring for each rock | Keep out of the rings |
| Satellite | It spins fast | Shield or jump, twice: it comes back |
| Sneeze (only when he's angry) | Breathes in | Shield |

Winning unlocks Uncle Ed, his house, and the Moon, and puts a star on your fighter's card.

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
| My Beard | A grabber. Every special latches on | Face Hugger | Scuttle Snatch | Whisker Lasso | Rug Trap | Yes |
| Bumblebee | Small and floaty. Strongest at home | Eat Flakes | Fin Dash | Bubble Lift | Bubble Nest (Whirlpool at home) | Yes |
| Clean Queen (bonus) | Keeps you away with soap and puddles | Soap Spray | Vacuum Charge | Broom Ride | Wet Floor | Yes |
| Blocky | Solid. No arms, no legs, no mouth, no problem | Mini Block | Block Slide | Stack Up | Heavy Block | Yes |
| Gingy | Quick and tricky | Gumdrop | Can't Catch Me! | Candy Cane Vault | Cookie Crumble | Yes |
| My Butt | Short, heavy hitter | Butt Cannon | Cheeky Charge | Fart Fart | Butt Slam | Yes |

Uncle Ed unlocks when you win Arcade mode. There's also a secret code (**spoiler!**): type `soap` on the showdown screen, or tap the game's name 7 times. Beating Uncle Poop with Clean Queen works too, because she scrubs him clean. He and his house stay unlocked on that computer.
