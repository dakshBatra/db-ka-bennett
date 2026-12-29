# Bennett Walk

**Play it: https://db-ka-bennett.vercel.app**

![DB and Claude at the Food Street gate](img/cover.jpg)

A realistic 3D campus you can walk around in your browser, on a laptop or a phone. You play as DB, with Claude the little orange robot tagging along.

Fan-made, just for fun. This is not an official university page.

## What you can do

- Walk, run and jump anywhere on a big campus, or take a cycle
- 19 missions, each with a prize you see before you start: faster running, higher jumps, new guns, laser eyes, a smoke bomb, a wrench, a Key Cloner, and a sports car you can only win
- Play the story: eight chapters about a stolen sound system, with a chase, a stage to defend and a boss fight in a black tank
- Raid the army base: fuel tanks, three battle tanks and a six star escape
- Steal police cars, the army jeep and even a tank, and use them. Grenades and sticky bombs too
- Race Veer, Anaya and Kiaan on three tracks, bat in a cricket match, or turn on the fest night and win the dance battle
- Earn rupees and spend them in the campus shop, the outfit corner and the car workshop
- Watch your best moments again from other angles with the replay camera, and see your numbers on the stats page
- Make trouble and somebody nearby calls for help. Stars rise with how many people you take down: guards at 1, police from 2, and only much later the army at 5, with its own arrival scene. At 6 the whole campus is closed. Get out of the search circle to lose them
- Guns with real recoil, reloading and aiming, and a weapon wheel that slows the world down (hold Tab). People who are shot fall and stay down, without blood. Point a gun at somebody and the hands go up; people who find somebody on the ground stop, run or kneel down to help; run into someone and they stumble. Guards, police and soldiers drop magazines and guns you can pick up
- Take any normal car on campus, and find four hidden supercars that only the Key Cloner opens
- A race circuit, Innovation Park, a container yard and a solar field on the new south side (these four are made up for the game)
- Graphics from Low to Ultra (Ultra is for strong laptops), or Auto, which picks what runs smoothly
- Morning, golden hour, night, rain with real puddles, and fog
- Eat at the food trucks on Food Street
- Go inside the library, the gym, a hostel room and more
- Meet the gang, pet the dogs, kick a football, sing on the stage
- Fill DB's passport with place stamps. All the food is free to try
- Find **four hidden stars**. They are not on the map, nothing points at them, and each one wants something different from you. Claude has riddles, and a firmer hint if you search for a long time. Find all four and there is a surprise
- Change the time of day (morning, golden hour, night, rain, fog) and DB's look

## Controls

| | Laptop | Phone |
|---|---|---|
| Walk | W A S D or arrow keys | Drag on the left side, or tap where you want to go |
| Look around | Click once, then just move the mouse or trackpad. Esc brings the cursor back | Drag on the right side |
| Run / jump | Shift / Space | Push the stick far / Jump button |
| Missions | J | The Missions button under the small map |
| Weapons | Hold Tab to choose, X for the next one, left click to shoot, right click to aim, R to reload | Hold the weapon button to choose, then Fire, Aim and Reload |
| Crouch / other shoulder | N / Y | The crouch button |
| Grenade / sticky bomb | Hold G / U, and U again to set it off | The round buttons |
| Money and shops / replay | K / I | In the phone menu |
| Dash / smoke bomb / call the car | Z / C / L | The round buttons |
| Drive | W A S D, Space to drift, Shift for nitro | The stick, Drift and Nitro buttons |
| Do something | E or click | Tap the button that pops up |
| Get in or out of a car | F | Tap the button that pops up |
| Eat what you are holding | F | Tap the button that pops up |
| Map / passport / hint | M / B / H | Buttons on screen |
| Photo / weather and time / dance moves | P / T / Q | Buttons on screen, weather is in the phone menu |

Your progress is saved only in your own browser. Nothing is collected or sent anywhere.

## Run it yourself

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install
npm run build
```

Then serve the `dist` folder with any static server, for example `npx serve dist`. The build also writes `Bennett Walk.html`, a single file that opens with a double click.

Every push to `main` goes live on https://db-ka-bennett.vercel.app by itself after a minute or so.

Visits are counted with Vercel Web Analytics: anonymous totals only, no cookies and no names.

## How it is made

Plain JavaScript and [three.js](https://threejs.org), with no game engine. The campus is built from code when the page opens. DB was modelled in Blender and packed into small files (`models/*.dbm`). Made with [Claude Code](https://claude.com/claude-code).

| Folder | What is in it |
|---|---|
| `src/world` | The campus: map, buildings, food trucks, trees, rooms, sky |
| `src/chars` | DB, the gang, other people, guards, dogs, birds |
| `src/play` | Walking, rides, food, missions, story, races, cricket, fest, shops, guards, the car, the four stars |
| `src/engine` | Surfaces, lighting, picture effects, sound |
| `src/ui` | Buttons, map, phone, passport, dialogs |
| `tools` | Scripts that prepared the surfaces, skies, people and models |

## Credits

See [CREDITS.md](CREDITS.md).
