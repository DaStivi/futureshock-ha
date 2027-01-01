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

## Licence

[MIT](LICENSE). Original work © 2026 Fabio Petriccione.
