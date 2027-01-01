# Futureshock

**English** | [Deutsch](README.de.md)

A fork of [Flatwhite](https://github.com/flatwhiteflow/flatwhite-ha) by Fabio Petriccione (MIT), a dashboard card for Home Assistant. Futureshock adds a German interface and more pages and cards. It is not affiliated with the original project.

![Overview](docs/futureshock/overview-en.png)

| Maintenance | Security | Arrange cards |
|---|---|---|
| ![Maintenance](docs/futureshock/maintenance-en.png) | ![Security](docs/futureshock/security-en.png) | ![Arrange cards](docs/futureshock/arrange-en.png) |

<sub>All screenshots use made-up test data.</sub>

## What is different

- German interface, in addition to English, French and Dutch (follows the Home Assistant language)
- Pages for floor plan, security and maintenance
- Panels with sensor values, switches, links, smoke detectors, updates and dial gauges
- To-do and shopping lists with adding and ticking off
- Arrange cards: order, width and new rows, saved per user
- Warnings below "Happening now"
- The whole light tile toggles; swipe to change the music player
- Optional colour theme for all of Home Assistant
- Uses the full width of wide and ultrawide screens
- Racing green backdrop and your own colour with suggested second colours
- "Stop all" and "Mute all" on the music card; a Music Assistant player and the speaker's own entity with the same name become one tile automatically; otherwise `also:` on a `media` entry shows a speaker's second entity (e.g. Alexa beside Music Assistant) while it plays something else
- Colour-blind mode (blue and orange, warnings with a sign) and high contrast mode

## Installation

**HACS** (needs a published release in this repository): HACS → ⋮ → Custom repositories → `https://github.com/DaStivi/futureshock-ha`, type *Dashboard* → download *Futureshock*.

**By hand:**

1. Build with [Bun](https://bun.sh): `bun install && bun run build`
2. Copy `dist/futureshock-home.js` to `config/www/`
3. Settings → Dashboards → ⋮ → Resources → add `/local/futureshock-home.js` as *JavaScript module*
4. Add the card `custom:futureshock-home-card` to a view of type *Panel*

Do not load Flatwhite and Futureshock at the same time.

Own product photos go to `config/www/futureshock-ha/photos/`.

## Options added by this fork

```yaml
type: custom:futureshock-home-card
plan: dashboard-floorplan          # url_path of a dashboard; its first card is the floor plan
camera_light: light.patio     # "Floodlight" button on the camera picture
ha_theme: false                  # true also colours the sidebar and other HA pages
todos:
  - { entity: todo.shopping, name: Shopping list }
panels:
  - title: Internet
    page: maint                  # maint, security, or leave out for the overview
    gauges:
      - { name: Download, entity: sensor.download_kbs, max: sensor.download_max_kbit }
    items:
      - { name: Home Assistant, entity: sensor.ha_installed, latest: sensor.ha_latest }
  - title: Smoke detectors
    page: maint
    items:
      - { name: Hallway, entity: sensor.detector_battery, alarm: binary_sensor.detector_alarm, life: binary_sensor.detector_end_of_life }
  - title: Doors
    page: security
    items:
      - { name: Front door, entity: binary_sensor.front_door, labels: { "on": Open, "off": Closed }, bad: "on" }
alerts:
  - { entity: sensor.co2, name: CO2 living room, above: 1200 }
vacuum_battery: sensor.vacuum_battery
vacuum_suction: select.vacuum_suction
```

The page bar appears as soon as a panel has `page: security` or `page: maint`, or `plan` is set.

Without `todos`, every to-do list in Home Assistant gets a card (hidden and excluded ones do not). `todos: []` shows none. To arrange cards, open the palette button at the bottom right.

`ha_theme` is remembered per browser: turning it off takes effect there once the dashboard has been opened again.

Dial gauges expect the rate in kB/s and the line rate in kbit/s.

All other options are those of Flatwhite: see the [original documentation](docs/FLATWHITE.md).

## Floor plan with Sweet Home 3D

![Floor plan page](docs/futureshock/floorplan-en.png)

<sub>The plan in this picture is a simple drawing for illustration, not a render.</sub>

One way to get a plan with lights that follow Home Assistant is [Sweet Home 3D](https://www.sweethome3d.com) (free) with the [Home Assistant Floor Plan plugin](https://github.com/shmuelzon/home-assistant-floor-plan) by shmuelzon:

1. Model your home in Sweet Home 3D.
2. Download the plugin from its [releases page](https://github.com/shmuelzon/home-assistant-floor-plan/releases) and install it by opening the `.sh3p` file.
3. Name each light in the model after its entity in Home Assistant, e.g. `light.living_room`. Only visible lights with a power above 0 % are used.
4. Run **Tools → Home Assistant Floor Plan**. It renders the images and writes `floorplan.yaml`.
5. Copy the images to your `config/www/` folder (the paths must match those in the YAML).
6. Create a separate dashboard, e.g. with the URL `dashboard-floorplan`, and paste the YAML as its **first card** (a `picture-elements` card).
7. Set `plan: dashboard-floorplan` in the Futureshock card.

The page background shows through if the images are transparent.

## Licence

[MIT](LICENSE). Original work © 2026 Fabio Petriccione.

## 3D plan (`futureshock-3d-card`)
A second, separate file (`futureshock-3d.js`) that shows your home straight from a saved Sweet Home 3D file: walls, doors, windows, floors and furniture, turnable with mouse or finger, by storey, with lowered walls.

Name a lamp or any piece in Sweet Home 3D after its entity ID (`light.kitchen`), or map names with `entities`. Lamps light up with their brightness and colour; tap to switch, hold for details.

```yaml
type: custom:futureshock-3d-card
file: /local/plan-some-hard-to-guess-name.sh3d
height: calc(100vh - 80px)
entities:
  Floor lamp: light.floor_lamp
```
Files under `/local` can be fetched without logging in, so give the plan a name that is hard to guess. Rendering uses [three.js](https://threejs.org) (MIT) and [fflate](https://github.com/101arrowz/fflate) (MIT).
