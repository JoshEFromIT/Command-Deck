# Command-Deck

[Play Command Deck](https://command-deck-orbit-72.joshelkins08.chatgpt.site) · **Meridian V6**

Pilot the Meridian heavy cruiser, explore six connected decks, deliver supplies and bring stranded crews home. The game runs in a WebGL browser with touch, keyboard or gamepad controls. A landscape screen gives the instruments more room.

## First flight

1. Select **Missions → Accept mission** to start **Cold chain**.
2. Select **Dock at Haven** on the route display. When the docking sequence ends, select **Load vaccine cases** and let the transfer finish.
3. Follow **Undock → Land on Caldera → Deliver vaccines**. Open Missions to accept **Silent beacon**.
4. For a rescue, follow the bearing or select **Guide to beacon**. Slow to 8% thrust or less within 55 m, then begin recovery. Stay in range until the transfer finishes.

The campaign has four contracts, nine transfers, ten supply units and ten survivors. Mission acceptance and completed transfers are saved in local storage when available. A reload restores that progress in the same browser. Ship position, damage and unfinished transfers reset.

## Damage and disasters

Combat → Damage level sets how badly a hit can hurt: Standard, Severe or Catastrophic. Combat → Damage trial strikes your own ship once the interlocks are released, and stages six disasters around you on foot: console overload, overhead collapse, fire front, gravity failure, explosive decompression and reactor surge. Hard hits near you in battle set the same sequences off. Refit restores the ship and crew.

Settings → Motion effects → Gentle reduces camera shake and turns off slow motion. It starts on Gentle when your system asks for reduced motion.

To add a disaster, add a row to `dist/sequences.js`: a list of times, verbs and arguments. `dist/stage.js` holds what each verb looks and sounds like.

## Controls

| Action | Keyboard or touch |
| --- | --- |
| View the bridge or exterior | V or the view button |
| Plot a mission or open navigation | N for missions, H for navigation |
| Steer or walk | W A S D or the left stick. Drag the scene to look around. |
| Set thrust | Drag the shifter, tap a notch, or press Q and R |
| Walk around the ship | B or Walk. Turn toward a station and use E or the prompt. Tap the floor to walk there. |
| Change decks | Enter the lift and use the wall display or keys 1–6 |
| Resume piloting | Return to the bridge chair on deck 01 and interact |
| Dock, jump or land | O, J or G |
| View systems or open combat | Y or T |
| Fire beams and missiles | Hold Space or Fire |
| Launch a torpedo | Z or Torpedo. Wait for reload before firing again. |

For a duel, select **Combat → Engage Kestrel** in open space. Break its shields before launching a torpedo at its engines. Shift thrust when the warning appears to dodge incoming missiles or torpedoes. Dock at Haven for repairs and resupply.

## Run locally

Serve the project from the repository root. All required models, textures, audio, fonts and JavaScript are bundled in the dist directory.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open [the local game](http://127.0.0.1:8080/) in a browser with WebGL enabled. No build or package installation is needed. For an older open session, reload and look for the V6 badge.

## Tests

Run both suites from the repository root with Node.js 24.

```sh
node tests.mjs
node scene-tests.mjs
```

The first suite checks ship systems, inputs, combat and flight physics. The second parses all seven GLB models, checks walking routes and scene transforms, and plays through the campaign with checkpoint reloads. Its graphics and audio checks are limited to CPU-side behavior. Verify rendering, touch controls and sound in a browser.

[Third-party credits](dist/credits.txt) are also available under **Pause → Asset credits**.
