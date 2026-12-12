# 3D Gallery Portfolio — Plan

Turn the portfolio into a small video-game gallery. Visitors **drive a boxy, wheeled rover
with a screen face** through **themed rooms: one per job, plus a big Garage for projects**, seen from a **high angled
chase camera**. Rolling up to a frame and pressing **E** (or tapping it) opens a readable
**2D detail panel**. A **minimap** sits in the top-right corner. The current site stays
available as the **classic view**.

Mockups: the "3D gallery portfolio mockups" canvas (gallery map, title screen, driving view,
exhibit panel with a personal photo, phone view).

## Decisions so far

| Topic | Decision |
| --- | --- |
| Player | A boxy four-wheeled rover with a screen face (eyes and expressions; it can flash an exhibit's icon when you're close). Arcade driving: WASD/arrows, no drifting or boost. |
| Camera | High angled chase: about 45° above and behind the rover, smoothly following it, so you see the whole room. |
| Look | Stylized, toy-like game graphics: chunky low-poly shapes, flat bright colours per room, dark outlines and soft shadows. Calmer than a full physics playground. |
| Rooms | A themed room per job, education, skills and contact; all projects share one big Garage with a themed bay each. Everything opens off a Main Hall with the Lobby in the middle. |
| Set dressing | Themed props and extra wall pieces in every room (posters, signs, photos); nothing gets knocked around. |
| Personal photos | Any wall piece can show one of your own pictures (for example, a grad-gown photo in the Graduation Hall). |
| Sound | Motor hum, UI clicks and per-room ambience; muted until the visitor turns it on. |
| Navigation help | Minimap top-right, full map on M, Tab auto-drives to the next room. |
| Fallback | Classic site at `/classic`; weak devices, no WebGL, or `prefers-reduced-motion` go there automatically. |
| Content | One source of truth: `src/data/portfolio.ts`, extended with education and per-room photos. |

## Rooms

| Room | Exhibit | Theme and props |
| --- | --- | --- |
| Lobby (in Main Hall) | Intro | Your portrait, "Hi, I'm Siddhant", a controls sign. Rover starts here. |
| Graduation Hall | Education (Georgia Tech B.S./M.S. CS) | Grad-gown photo (added), diploma frame, class banners. Education is in the data file. |
| Vision Lab | GT Research Assistant | Lab benches, camera rigs, model-training screens, fairness audit board. |
| Checkout Floor | NCR Voyix | Checkout lanes, POS screens, store shelves, a cluster rack. |
| Document Vault | Centene | Conveyor carrying files into a cloud vault, filing cabinets, keycard door. |
| Cleanup Depot | World Wide Technology | Recycling bins for retired apps, an Azure cloud, a sweeping bot, dry-run checklists. |
| The Garage | All projects | One big room with three roll-up doors and a themed bay per project: **Trading Bay** (Trade Lens: ticker boards, sentiment charts), **Arcade Bay** (BORD: task board, coin machines, goal bell), **Block Yard** (Blockchain: tower of chained blocks), **Server Corner** (Edge Sync: two servers trading packets), **Workbench** (this portfolio: tools, sketches, a rover on a lift). |
| Workshop | Skills | One tool wall per skill group. |
| Mailroom | Contact | Mail slots, contact-form desk, LinkedIn/GitHub postboxes. |
| Main Hall | — | Benches, plants, signposts, the resume kiosk. |

New jobs get a new room from a small set of reusable room templates, and new projects get a new
bay in the Garage (see Rooms as data below), so the building grows with the resume.

## Tech stack

| Need | Choice | Why |
| --- | --- | --- |
| 3D rendering in React | [`three`](https://threejs.org) + [`@react-three/fiber`](https://r3f.docs.pmnd.rs) | Write the 3D world as React components next to the existing app. |
| Helpers | [`@react-three/drei`](https://drei.docs.pmnd.rs) | Keyboard input, model/texture loading, 3D text for signs, soft shadows, outlines. |
| Driving and walls | [`@react-three/rapier`](https://github.com/pmndrs/react-three-rapier) | The rover is a physics body that can't drive through walls; sensor zones detect "near an exhibit" and "entered a room". |
| Game state | [`zustand`](https://github.com/pmndrs/zustand) | Tiny store shared by the 3D world and the DOM HUD (current room, nearby exhibit, open panel, sound on/off). |
| Sound | [`howler`](https://howlerjs.com) | Simple looping ambience and effects, with one global mute. |
| HUD, panels, minimap | Existing React + Tailwind | Real DOM: readable, accessible, easy to style. |

**Art assets:** props come from free CC0 low-poly packs (Kenney, Quaternius, Poly Pizza CC0
models) as `.glb` files, recoloured to each room's palette. The rover and room shells are
built in code from simple shapes. No Blender is needed to start; anything custom can be
modelled later.

## Routes

```
/          → Gallery (lazy-loaded; title screen shows while the 3D chunk + models load)
/classic   → current single-page site
*          → 404
```

The 3D code and models load only on `/`, so `/classic` stays as light as today. Device
check before starting: WebGL2, not `prefers-reduced-motion`, and a rough capability check.
The visitor's choice is remembered in `localStorage`.

## Folder structure

```
src/
  data/
    portfolio.ts                 # all content (exists); add education + photos
    rooms.ts                     # which exhibit goes in which room, room theme, props, photo slots
  pages/
    Gallery.tsx                  # route: title screen → <World/> + <Hud/>
    Classic.tsx                  # route: today's Index page
  gallery/
    World.tsx                    # <Canvas>, lights, physics world, camera
    layout.ts                    # turns rooms.ts into positions: Main Hall, doorways, room shells
    store.ts                     # zustand game state
    rooms/
      RoomShell.tsx              # floor, walls, doorway, colour theme
      themes/                    # one file per theme: CheckoutFloor, VisionLab, DocumentVault, Garage, ...
      garage/                    # bay themes: TradingBay, ArcadeBay, BlockYard, ServerCorner, Workbench
    exhibits/
      ExhibitFrame.tsx           # main frame + spotlight + plaque + proximity sensor
      WallPiece.tsx              # posters, signs, and your own photos
    player/
      Rover.tsx                  # body, wheels that spin and steer, screen face
      useDriveControls.ts        # keyboard + touch joystick → throttle/steer
      ChaseCamera.tsx            # high angled follow camera
      autoDrive.ts               # Tab: drive along doorway waypoints to the next room
    audio/
      sounds.ts                  # motor hum tied to speed, ambience per room, UI clicks
    hud/
      Hud.tsx                    # room card, minimap, sound toggle, prompts, controls hint
      Minimap.tsx  FullMap.tsx   # both drawn from layout.ts
      ExhibitPanel.tsx           # slide-in detail panel
      TouchControls.tsx          # joystick + action button
      TitleScreen.tsx            # start / classic buttons, load progress
public/
  models/                        # .glb props
  photos/                        # your own pictures (grad gown, etc.)
  audio/                         # sound effects and ambience
```

## Rooms as data

`rooms.ts` lists each room: its exhibit (by id from `portfolio.ts`), its theme (which props
and colours to use), and any wall pieces, including your photos:

```ts
{ id: "graduation-hall", exhibit: "education", theme: "graduation",
  wallPieces: [{ kind: "photo", src: "/photos/grad-gown.jpg", caption: "Class of 2027" }] }
```

`layout.ts` places the rooms around the Main Hall in order and builds the minimap from the
same numbers, so the map is always correct.

## How the pieces talk

1. The rover drives with arcade physics; walls and props are static colliders.
2. Each room has a sensor: entering it updates the room card, the minimap highlight and the
   ambience.
3. Each exhibit frame has a sensor in front: entering it shows "E · View NCR Voyix" and the
   rover's screen shows that exhibit's icon.
4. E / tap opens the panel: the camera swoops to the frame, driving pauses, and
   `ExhibitPanel` renders the item from the data file. Esc or Close returns to driving.
5. Tab auto-drives along doorway waypoints to the next room you haven't visited.

## Accessibility, SEO and recruiters

- Panels, HUD and title screen are real DOM: keyboard-focusable and screen-reader friendly.
- The gallery works keyboard-only (drive with arrows, E, Esc, Tab, M).
- `/classic` stays crawlable and fast; both views link to each other.

## Performance budget

- 3D chunk under ~450 KB gzipped plus about 2–4 MB of models and textures, loaded behind the
  title screen.
- Shared materials, instanced repeated props, DPR capped at 1.5, one shadow-casting light.
- Target 60 fps on a laptop's built-in graphics; rooms out of view are not drawn.

## Milestones

1. **Scaffold**: routes, title screen, device check, install the 3D and sound packages.
2. **Driving**: the rover with arcade controls in a test room, chase camera, walls.
3. **Building**: Main Hall + room shells from `rooms.ts`, doorways, minimap and full map.
4. **Exhibits**: frames, sensors, prompts, detail panel, Tab auto-drive; add education to the data.
5. **Themes**: props and colours for each room, wall pieces, your photos.
6. **Sound and touch**: effects and ambience with mute, joystick and tap controls, auto-classic.
7. **Polish**: loading, performance pass, accessibility check, deploy.

## Still to decide

- Your photos: which pictures go in which rooms (grad gown in the Graduation Hall; others?).
- Education details for the panel: focus areas/threads, coursework, activities.
- The site's public URL (for `og:image` / `og:url` link previews) and where it's hosted.

## Done 2026-12-12 (from the 2026-12-11 to-do list)

- Garage: stylized rear-engine sports coupe on a turning display platform (no badges).
- Hall carpet: Persian-style runner.
- Bigger prompt zones: single-exhibit rooms prompt from just inside the door; bigger rings.
- Mailroom: GitHub, Email and Résumé objects you drive up to and open with E.
- Title page: crumpled sketchbook page with a cutout of Sid and two ways in.
- Buzz and Cloud statues stay as original stand-ins (other people's characters).

## Done 2026-12-12 (later)

- The player is a schnauzer puppy (same physics); auto-walk does three-point turns.
- Fuller Vision Lab, Document Vault and Cleanup Depot.
- Milestone 6, sound and touch:
  - Sound is synthesised with Web Audio (no files): paw-steps, a soft pad per room, cues for
    prompts, panels, links and room changes, and a bark (B). Off until turned on (button or N);
    the choice is remembered and resumes on the next visit's start click.
  - Touch: joystick (bottom left), Woof / Next / Map buttons and a big action button (View,
    Open, Email). Phones and tablets now get the gallery instead of the classic site.
  - Auto-classic stays for no WebGL2, reduced motion and low-power devices.

## Done 2026-12-12 (evening)

- Sound on by default after Enter; "Space Jazz" (Kevin MacLeod, CC BY 4.0) loops as the music,
  credited on the title page. Room cues kept. Realistic synthesised bark; unprompted barks.
- T / Trick button: a backflip. Car turntable is solid. Open golf sim on the Garage back wall.
- CosmoSim replaces Sid's BlockChain (Orbit Bay: satellite, ground-station dish, results easel).
- `/classic` is now a minimal research-style homepage (serif text, blue links, one column).
- Milestone 7 so far: the 3D world downloads behind the title page and never on `/classic`
  (first load ~74 KB gzipped); a failed download offers the simple site; screen-reader summary
  in the gallery; real page title and link-preview text.

Physics engine size (done): `@dimforge/rapier3d-compat` is aliased to `src/gallery/rapier.ts`,
which uses the plain `@dimforge/rapier3d` build with its .wasm as a separate file
(vite-plugin-wasm, build target es2022). 3D chunk ~293 KB gzipped plus a 1.4 MB .wasm
(~530 KB compressed in transit), cached separately. The host must serve .wasm as
`application/wasm` and compress it.

Still open for milestone 7:
- Deploy: needs a host and domain decision. When deploying: SPA fallback to index.html (so
  /classic survives a refresh), absolute og:image URL, and nosniff / frame-ancestors /
  Referrer-Policy / HSTS headers (CSP must allow Google Fonts).
