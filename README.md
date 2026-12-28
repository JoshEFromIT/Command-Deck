# Command Deck

Captain the heavy cruiser **Meridian**: fly her, fight her, land her and walk every deck. The game runs in any browser with WebGL, with a keyboard, a gamepad or touch. There is no build step and nothing to install.

[An earlier version is hosted here](https://command-deck-orbit-72.joshelkins08.chatgpt.site). To put this one online, see [Deploy](#deploy).

## Run it

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Then open <http://127.0.0.1:8080/>. A landscape screen gives the view more room.

## What is in it

- **The ship.** Fourteen decks from the bridge to the reactor, with crew and residents who live and work there. On deck 10 eight homes are open to visitors, each with its owner's work in it. Every deck can be sealed, darkened, evacuated, vented or jettisoned, and the ship and the people aboard feel it.
- **Seven star systems**, each with its own sky, planet and hazards. The star chart plans the jumps.
- **Flight from orbit to the ground.** Entry heat, clouds, stall, a hover field, landing gear, water landings and diving. Thrusters push her sideways, up and down. Landing can go by steps, each on your word or flown by hand, on the pad, open ground or water. Autoland, course hold and a climb to orbit fly with the same controls you do.
- **A city on every coast.** A thousand buildings on real streets, with a canal, bridges, a harbour and a port you can land at. Cars wait at the lights, flyers keep to their lanes and boats leave a wake. The same plan stands on six worlds: lived in, snowed under, burned out or long abandoned.
- **Weapons over a planet.** Beams, missile salvos, torpedoes with up to three warheads and a rail gun hit whatever stands in their way. Walls open on the rooms behind them, blocks lose a side, fires spread from house to house, towers lean and fall on their neighbours, and craters stay. A camera can ride along with a shot. The city sounds its sirens and clears out, and the ship asks for your word before it fires where people still are.
- **Crashes.** Houses give way to her, and a tower holds her until she has forced her way through, then falls. Hillsides throw her off, and the sea lets her skip or swallows her. Each blow opens the hull where it lands, and a hard one takes an engine off. The crew climb over obstacles until you hold the dive for a second. **Pause → Collision guard → Off** leaves that to you.
- **Weather and hours.** Every world has its own run of weather, from fair to its worst: thunderstorms, blizzards, ash falls, dust storms, dry lightning. Streets get wet and dry again, gusts lean on the ship, lightning finds the tallest tower, and woods set alight burn downwind until it rains. By night the street lamps and windows come on. **Pause → Weather** and **Time of day** choose for you.
- **Woods** that suit each world: firs and aspens, palms and figs, burnt trunks, or plants that glow at night. Trees throw shadows, lean in the wind, burn, and carry snow.
- **A damage board** that keeps the account: lives lost, people evacuated, buildings and property, by kind and by cause, and what it has cost the ship.
- **Concord**, a harbour city inside a sphere, with a piloted approach, a berth and six districts to walk.
- **Twelve missions**: supply, rescue, medevac, survey and evacuation. Progress is kept in the browser.
- **Battles** that last: three scenarios, plus duels and drills. Damage shows on the hull and inside it, at three levels up to Catastrophic.

Start with **Missions → Accept mission**, or fly straight at the planet.

## Controls

**Pause → Controls** in the game lists everything, with the gamepad buttons.

| To do this | Press |
| --- | --- |
| Orders wheel: everything the ship can do | Tab |
| Display: quiet, clear or full | I |
| Layout: full view or clamshell | \\ |
| Steer or walk | W A S D |
| Thrust down, up | Q, R, or the lever. It rests in a notch every ten percent |
| Burn past full thrust, full stop | Hold Shift, Backspace |
| Bridge or exterior | V |
| Leave the chair, use something | B, E |
| Hover, land, climb to orbit | F, U |
| Slide or turn with the side thrusters | Hold , or . |
| Rise, sink | Hold ; or / |
| Put the thrusters on the stick, in open space | F |
| Next landing step | Enter |
| Gear, heat shield, course hold | G, K, L |
| Fire, torpedo, lock | Space, Z, X |
| Arm the weapons over a planet, make them safe | T |
| Then: beams, missile, torpedo, rail gun | Hold Space, C, Z, B. The mouse aims |
| Missile salvo, two or three warheads | Hold C, hold Z |
| Lock on to the next building | X |
| Hyperspace, dock | J, O |
| Go to the damage | 0 |
| Full screen, and back | Alt Enter |

The quiet display shows an instrument only when it matters. Clear leaves nothing but the view, and full keeps every instrument up.

Push to dive and pull to climb. Pause has a switch for that, along with the alarm sound, damage level, ship finish and home port. Motion effects → Gentle reduces camera shake and starts on when your system asks for reduced motion. Frame rate → Shown puts the speed of the game in the corner, which helps when choosing a graphics setting.

### On a touch screen

| To do this | Use |
| --- | --- |
| Steer or walk | The ring at the lower left. It comes to your thumb |
| Thrust; in the hover, up and down | The lever on the right |
| Hyperdrive | Push the lever over the striped stop. Pull it back out to stand down |
| Give any order | Tap **Orders**, then tap an order or slide to it and let go. Or hold **Orders** and slide straight to it |
| Walk somewhere, use something, aim, lock on | Tap it |
| Look around, come closer | Drag, pinch |
| Draw the beams across the ground | Hold **Beams** and slide |
| Missile salvo, heavier torpedoes | Hold **Missile** or **Torpedo** |

The first line of the pause menu names the build, which is worth quoting when you report something.

### Clamshell

A second layout for a phone that folds, or any screen held upright: the picture above, the helm below. The full view stays as it is, and the key with the two halves at the top right goes from one to the other. So does `\`, and **Pause → Layout**.

| On the helm | What it does |
| --- | --- |
| Display | Shows flight, tactical, drive, ship or map, whichever the moment calls for. A key beside it picks another page until something new happens |
| Tap the display | Opens what belongs to the page. On the map it is a place to walk to |
| Drag across the display | Looks around, so the hand stays off the picture. On foot a pad takes the lever's place for that |
| Hinge | Drag it to where the phone folds. It falls into place there, and every screen remembers its own |

Menus and the orders wheel open below the fold as well. On a narrow phone, such as the closed iPhone Duo, the helm leaves out the display and shows the panel or the map between the stick and the lever when there is something to see. Turned on its side the phone has no height to share, so the full view comes back until it stands up again.

Browsers that tell a page how the phone is folded get a third choice, **When folded**. Safari 27 has this behind a feature flag, so until Apple switches it on the hinge starts at half the height of the glass.

### Full screen

The layout is made for the two screens of an iPhone Duo, open, closed and side by side with another app, and for everything larger. It follows the phone while it is folded or turned.

| Device | How |
| --- | --- |
| Computer, iPad, Android | The corners button at the top right, **Pause → Full screen**, or Alt Enter. The game remembers it and takes the screen again on your next visit |
| iPhone, in Safari | **Page Menu → Hide Toolbar** |
| iPhone, from an address of your own | **Page Menu → Share → Add to Home Screen**, with **Open as Web App** on. It then runs without any bars |

iPhones do not let a page take the whole screen, so there the game shows these steps instead of the button. On an iPad a quick pull downward leaves full screen, and pulling back the stick or the lever can look like one. When that happens your next tap brings it back.

## How the code is organised

Everything is plain ES modules in `dist/`. Sixteen ideas hold it together.

1. **Data in tables, behaviour in one place.** Decks (`floors.js`), city districts (`districts.js`), star systems (`stars.js`), disasters (`sequences.js`), sound effects (`sound.js`) and the help page (`manual.js`) are lists. To add a room, a system or a disaster, add a row.
2. **The simulation knows nothing about the screen.** `ship.js`, `aero.js`, `battle.js`, `habitat.js`, `docking.js`, `hearing.js` and their neighbours are arithmetic on plain objects, so the tests run them at 20, 60 and 120 frames a second without a browser. The renderer only reads them. Over a planet, `gunnery.js` works out where a shot goes and `ruin.js` what breaks, burns and falls. They report events, and `siege.js` turns those into fire, dust and noise.
3. **One flight model, several pilots.** `autopilot.js` holds interchangeable programmes that look at the flight and return the same stick input a person would give. `conn.js` stands between the hands and the model, and decides who is flying.
4. **One table for one machine.** `thrusters.js` lists the 26 nozzles: where each sits, which way it blows and how strong it is. The physics asks it for a push, `jets.js` draws whatever is burning and `hearing.js` listens to it, so what you see is what moves her. `landing.js` is a state machine written the same way, as a list of steps that say how to fly and when they are done.
5. **One plan for one place.** `capital.js` is the coast city as data: its ground, streets, water and every building. The renderer (`downtown.js`, `masonry.js`, `traffic.js`), the flight model, the camera, the landing computer and the tests all read it, so a roof you can see is a roof you can hit. Wall types are a table in `fronts.js`, and the shader works out windows, sills and rooms from it for each pixel, so a building stays a few triangles. `rooftops.js` furnishes the roofs from the same plan.
6. **Work moves to the GPU or to idle frames.** Trees, buildings, traffic, dust, clouds and ground detail are placed in shaders or drawn as instances, and only what is in view is sent. `rehearsal.js` is a queue that makes every shader and picture before it is first needed, a few milliseconds per frame, starting behind the title. A deck is built by a generator that stops after each fitting, so it comes together during the lift ride without holding it up. `places.js` leaves out of the count whatever is hidden, and `fixtures.js` lends a fixed set of lamps to whoever needs one, because another number of lamps would mean another shader for every surface. Every shader passes `exact.js` on its way to the chip, which settles two things that the language leaves open: it asks for full precision wherever a picture is read, and it takes the sign off a number before raising it to a power. A desktop does the first anyway and some chips do the second, so without it the same shader is right on one machine and leaves black specks on another. If all that is not enough, `pace.js` draws a smaller picture. It is a feedback loop that backs off when a larger picture could not be kept up, so it settles instead of swinging.
7. **The screen is worked out from the state.** `hud.js` says what belongs on the display, `status.js` what the ship says, and `orders.js` which orders there are and what stands in their way. They are plain functions, so a test can ask what is on the screen in any situation. `screen.js`, `marks.js` and `wheel.js` draw the answer and touch an element only when its value is new. A key, a gamepad button, the bar and the wheel all end in the same table of orders in `game.js`. `touch.js` works out what a finger means from presses, moves and lifts alone, because browsers do not agree on what deserves a click.
8. **Losses are booked twice.** `tally.js` is a double-entry ledger. A loss is entered at the moment it happens, once under what was lost and once under what caused it, and the cause travels along with falling debris and spreading fire. The two sides must always add up, and the tests check that they do. `report()` reads the ledger and `board.js` draws the answer. Neither can change it.
9. **A crash is an exchange of energy.** `collide.js` runs inside the flight model's fixed step. A building has only so much energy to give, and takes it out of her speed for as long as she forces her way in. Stopping in a wall, scraping along it and ploughing through a street all follow from that one rule, at any frame rate. It reports each blow as an event. `crash.js` is a table with one row per kind of blow: what it does to the hull, the crew and the clock. When a part is torn off, the ship hands it to `castoff.js`, and from then on it belongs to the land. `perch.js` keeps the outside camera where it can see her among the towers.
10. **One weather for everything.** `climate.js` is a table of weathers and a small state machine that moves along it one step at a time. Light, cloud, rain, wind, wet streets, sound and the flight model all read the same few numbers from it, so they can never disagree. It is handed its dice and told where lightning may strike, which lets a test live through a storm in a moment and get the same one every time. `tempest.js` draws what falls, `lamps.js` lights the streets and `wildfire.js` works out how a fire moves through the woods.
11. **Light comes from the lamps you can see.** `voxels.js` turns the triangles of a deck into a grid of small cubes. It is plain arithmetic, so a test can build a room and measure it. `radiance.js` sends rays through that grid on the graphics chip. Every round lets the light bounce once more, and the rounds are averaged until nothing moves. A sofa shades the floor and colours the wall behind it without being listed anywhere. When all lamps dim together no ray is needed, because light adds up: one factor scales the whole answer. The deck at the other end of a lift ride is worked out in a second set of buffers, which changes places with the first before the doors open.
12. **A home is data, and a shut door saves work.** `homes.js` describes eight homes as four floor plans, each with an owner, colours and a craft, and any plan can be mirrored. `floors.js` turns that into furniture with footprints, `quarters.js` builds it from a kit of parts, `soft.js` does the upholstery and `books.js` fills the shelves. `company.js` puts the owners where the plan says, and a test walks through every home to see that it works. What is behind a shut door is not drawn: from the room you stand in, `interior.js` follows the open doors and shows only the rooms it reaches. If none of them has a window, the world outside is left out as well.
13. **Ask the browser, not the name of the device.** `fullscreen.js` looks at what a page may do here and picks one of four ways: a switch, the steps for an iPhone, a hint for a computer, or nothing because the game has the screen already. A new phone that allows more gets the switch without a change to the code. This is feature detection. The rules are plain functions with tests, and the one function that touches the page comes last. `marks.js` works the same way with the instruments: it measures where they stand and moves names and arrows out of their way, so no size of screen needs numbers of its own.
14. **What is seen first travels first.** `stores.js` is a priority queue of files. Each picture and model is ordered with how soon it will be seen, and moves up when something asks for it sooner. How a file is fetched is handed in, so a test can lose one and watch it being sent for again. `supply.js` picks the smaller edition for a phone, and `unpack.js`, a web worker, decodes pictures beside the game. It hands over plain bytes and not the browser's own bitmap. In Safari such a bitmap can arrive empty, and in WebKitGTK, which shares its engine, with the contents of another one, so walls stayed black or wore the picture of a crate. Bytes have one owner at any time, and whoever is handed them can read them. They cannot be closed like a bitmap, though, so the store strikes an order from its ledger at the moment it is handed over. Otherwise every picture would stay in memory for as long as the game runs. Until a picture is there, `pictures.js` puts its mean colour in its place. Decks, the land and Concord are generators that stop after every part, and `jobs.js` runs them a few milliseconds per frame. Whoever goes somewhere that is not ready keeps the last picture for a moment and is told why.
15. **A machine on a page is a picture, a spring and one number.** `hardware.py` models the thrust lever in centimetres and photographs it at 25 angles. `lever.js` holds the same sizes and answers three questions: where the grip is seen, which picture shows it there, and what the hand feels. A notch, a stop and a gate are a few lines of arithmetic, so the tests push the lever without a page, and one test reads both files and fails when their sizes drift apart. `screen.js` only draws the answer, and the flight code only hears a thrust setting, so either side can change without the other.
16. **Two layouts, one set of controls.** `fold.js` is a plain function from the size of the page to a layout: how high the picture is, how high the helm, and which kind of helm fits. The camera, the marks and the style sheet read its answer and never the size of the page, so none of them knows that a second layout exists. `clamshell.js` does not copy a single control. It carries each one down to the console and leaves a marker where it stood, by which it finds its way back, so names, handlers and state stay the same. The second display is a frame around the instruments that `displays.js` already draws for the bridge. Menus ask how much room they have been given, with a container query, and not how large the page is.

`grove.js` says where every plant stands, always the same ones, and `woods.js` draws them as pictures that `arbor.js` has taken of a few grown trees from all sides. `game.js` runs the frame loop and turns actions into calls. `lens.js` is the picture pipeline: ambient shadow, weather, bloom, then film response.

`textures.py`, `surfaces.py`, `sounds.py` and `hardware.py` made the bundled textures, recordings and the helm's hardware. You only need them to change those files, and each says at its head what it needs. Three more tools keep the download small, and `tests.mjs` says when one is due:

```sh
node links.mjs      # after adding a code file or an import: the page lists every file, so that all are fetched at once
python3 slim.py     # after changing a crew model: packs the movements to under half their size
python3 pocket.py   # after changing a picture or a model: makes the smaller edition for phones in dist/assets/pocket
```

## Tests

```sh
node tests.mjs          # systems, flight, combat, display, orders, sound, and that the help page is complete
node scene-tests.mjs    # models, every deck and walking route, all twelve missions
```

The third suite opens the game in a real browser, which catches mistakes in the drawing loop that the other two cannot see:

```sh
npm install --no-save playwright && npx playwright install chromium
node smoke.mjs
```

The fourth plays in Safari's engine, which forgives less than Chromium and is the one inside every iPhone. It compares each picture with its file, checks the precision of every shader, and gets under way and rides from the bridge to deck 2, which is built by hand, and to deck 8, which is generated. At each stop it also counts the pixels whose colour is no number, or one beyond all bounds:

```sh
sudo safaridriver --enable && node safari.mjs                                  # on a Mac, in Safari itself
DEVICE='iPhone Duo' node safari.mjs                                            # on a Mac with Xcode 27, on a simulated iPhone
sudo apt-get install webkit2gtk-driver xvfb && xvfb-run -a node safari.mjs     # on Linux, in WebKitGTK
```

They need Node.js 24. Colours, feel and sound still need a person to look and listen. `SHOTS=folder` makes the fourth suite keep a picture of every stop, and in the pipeline they are attached to each run. `WAYS=1` prints which ways to the graphics chip leave a picture as it is, and what the chip answers to sums that have no answer (`ways.mjs`); that is how the choices in ideas 6 and 14 were made. **Actions → Test and deploy → Run workflow** also plays on a simulated iPhone Duo when its name is given, and next to an older build for comparison.

## Deploy

`.github/workflows/deploy.yml` runs all four suites on every pull request and every push to `main`. When they pass on `main`, it publishes `dist/` to GitHub Pages. To switch that on, once:

1. Open **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Open **Actions → Test and deploy → Run workflow**.

The game is then at <https://joshefromit.github.io/Command-Deck/>, and every tested push to `main` updates it. Until Pages is on, the publishing step is skipped. `dist/` is a plain static site, so any web host works as well.

## Credits

Every model, texture, recording and typeface, with its author and licence, is in [dist/credits.txt](dist/credits.txt) and in the game under **Pause → Asset credits**.
