# Bennett Walk

**Play it: https://db-ka-bennett.vercel.app**

![DB and Claude at the Food Street gate](img/cover.jpg)

A realistic 3D campus you can walk around in your browser, on a laptop or a phone. You play as DB, with Claude the little orange robot tagging along.

Fan-made, just for fun. This is not an official university page.

## What you can do

- Walk, run and jump anywhere on campus, or take the cycle or the e-rickshaw
- Eat at the food trucks on Food Street
- Go inside the library, the gym, a hostel room and more
- Meet the gang, pet the dogs, talk to the Boss Duck, kick a football, sing on the stage
- Fill DB's passport with place stamps. All the food is free to try
- Find **four hidden stars**. They are not on the map, nothing points at them, and each one wants something different from you. Claude has riddles, and a firmer hint if you search for a long time. Find all four and there is a surprise
- Change the time of day (morning, golden hour, night, fog) and DB's look

## Controls

| | Laptop | Phone |
|---|---|---|
| Walk | W A S D or arrow keys | Drag on the left side, or tap where you want to go |
| Look around | Click once, then just move the mouse or trackpad. Esc brings the cursor back | Drag on the right side |
| Run / jump | Shift / Space | Push the stick far / Jump button |
| Do something | E or click | Tap the button that pops up |
| Eat what you are holding | F | Tap the button that pops up |
| Map / passport / hint | M / B / H | Buttons on screen |
| Photo / time of day / dance moves | P / T / Q | Buttons on screen |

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
| `src/chars` | DB, the gang, other people, dogs, ducks |
| `src/play` | Walking, rides, food, the four stars |
| `src/engine` | Surfaces, lighting, picture effects, sound |
| `src/ui` | Buttons, map, passport, dialogs |

## Credits

See [CREDITS.md](CREDITS.md).
