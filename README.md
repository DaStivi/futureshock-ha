# Futureshock

[English](#english) | [Deutsch](#deutsch)

## English

A fork of [Flatwhite](https://github.com/flatwhiteflow/flatwhite-ha) by Fabio Petriccione (MIT), a dashboard card for Home Assistant. Futureshock adds a German interface and more pages and cards. It is not affiliated with the original project.

![Overview](docs/futureshock/overview-en.png)

| Maintenance | Security | Arrange cards |
|---|---|---|
| ![Maintenance](docs/futureshock/maintenance-en.png) | ![Security](docs/futureshock/security-en.png) | ![Arrange cards](docs/futureshock/arrange-en.png) |

<sub>All screenshots use made-up test data.</sub>

### What is different

- German interface, in addition to English, French and Dutch (follows the Home Assistant language)
- Pages for floor plan, security and maintenance
- Panels with sensor values, switches, links, smoke detectors, updates and dial gauges
- To-do and shopping lists with adding and ticking off
- Arrange cards: order, width and new rows, saved per user
- Warnings below "Happening now"
- The whole light tile toggles; swipe to change the music player
- Optional colour theme for all of Home Assistant
- Uses the full width of wide and ultrawide screens
- The Home Assistant app on Android uses the matte, flicker-free material by default (no blur behind the cards); `effects: full` on the card brings the glass back
- Scrolling with a finger does not switch or dim lights
- An Energy page: present draw, consumption and cost for today, 7 days, month and year, history, distribution and devices (`energy_page: true`)
- Racing green backdrop and your own colour with suggested second colours
- "Stop all" and "Mute all" on the music card; a Music Assistant player and the speaker's own entity with the same name become one tile automatically; otherwise `also:` on a `media` entry shows a speaker's second entity (e.g. Alexa beside Music Assistant) while it plays something else
- A 3D floor plan card for Sweet Home 3D files, with a switch to the rendered pictures
- Colour-blind mode (blue and orange, warnings with a sign) and high contrast mode

### Installation

**With HACS** (HACS has to be installed):

[![Open Futureshock in HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=DaStivi&repository=futureshock-ha&category=plugin)

1. Click the button and confirm the address of your Home Assistant.
2. Add the repository and choose *Download*.
3. Reload the browser and add the card `custom:futureshock-home-card` to a view of type *Panel*.

Without the button: HACS → ⋮ → Custom repositories → `https://github.com/DaStivi/futureshock-ha`, type *Dashboard*.

**By hand:**

1. Build with [Bun](https://bun.sh): `bun install && bun run build`
2. Copy `dist/futureshock-home.js` to `config/www/`
3. Settings → Dashboards → ⋮ → Resources → add `/local/futureshock-home.js` as *JavaScript module*
4. Add the card `custom:futureshock-home-card` to a view of type *Panel*

Do not load Flatwhite and Futureshock at the same time.

Own product photos go to `config/www/futureshock-ha/photos/`.

### Options added by this fork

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

### Floor plan with Sweet Home 3D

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

#### 3D and pictures on the same page

Put the 3D card (below) on a dashboard of its own, e.g. `dashboard-3d`, and add `plan_3d: dashboard-3d` to the Futureshock card. With `plan` set too, the floor plan page gets a switch: **3D** or **Pictures** (the rendered images, as a fallback). The choice is remembered per browser; devices without WebGL start with the pictures. Without `plan`, the page shows only the 3D plan.

### 3D plan (`futureshock-3d-card`)
A second, separate file (`futureshock-3d.js`) that shows your home straight from a saved Sweet Home 3D file: walls, doors, windows, floors and furniture, turnable with mouse or finger, by storey, with lowered walls.

To install it, copy `futureshock-3d.js` from the release (or from `dist/` after building) to `config/www/` and add `/local/futureshock-3d.js` to the resources as *JavaScript module*.

Name a lamp or any piece in Sweet Home 3D after its entity ID (`light.kitchen`), or map names with `entities`. Lamps light up with their brightness and colour; tap to switch, hold for details.

```yaml
type: custom:futureshock-3d-card
file: /local/plan-some-hard-to-guess-name.sh3d
height: calc(100vh - 80px)
# background: '#1d1f27'   # default: transparent
entities:
  Floor lamp: light.floor_lamp
```
Files under `/local` can be fetched without logging in, so give the plan a name that is hard to guess. Rendering uses [three.js](https://threejs.org) (MIT) and [fflate](https://github.com/101arrowz/fflate) (MIT).

## Energy page

The day view covers the last 24 hours; its chart scrolls a week back.

If a meter drops out, its last value stays on show in grey.

```yaml
energy_page: true
```

Meters, price, costs, solar and devices come from Home Assistant's Energy dashboard. The live values need a power sensor next to each energy sensor. To choose yourself:

```yaml
energy_page:
  power:                             # meters; a plain entity id works too
    - { entity: sensor.meter_power, name: Main meter }
  max_watts: 6000                    # full scale of the dial
  devices:                           # replaces the devices of the Energy dashboard
    - { name: PC, energy: sensor.pc_energy_total, power: sensor.pc_power }
```

If the price sensor publishes the coming prices (EPEX Spot's `data` attribute), a price card shows them hour by hour with the cheapest three hours still to come.

## Deutsch

Ein Fork von [Flatwhite](https://github.com/flatwhiteflow/flatwhite-ha) von Fabio Petriccione (MIT), einer Dashboard-Karte für Home Assistant. Futureshock ergänzt eine deutsche Oberfläche sowie weitere Seiten und Kacheln. Es gehört nicht zum Originalprojekt.

![Übersicht](docs/futureshock/overview-de.png)

| Wartung | Sicherheit | Kacheln anordnen |
|---|---|---|
| ![Wartung](docs/futureshock/maintenance-de.png) | ![Sicherheit](docs/futureshock/security-de.png) | ![Kacheln anordnen](docs/futureshock/arrange-de.png) |

<sub>Alle Bildschirmfotos zeigen erfundene Testdaten.</sub>

### Was ist anders

- Deutsche Oberfläche, zusätzlich zu Englisch, Französisch und Niederländisch (folgt der Sprache von Home Assistant)
- Seiten für Grundriss, Sicherheit und Wartung
- Kacheln mit Sensorwerten, Schaltern, Links, Rauchmeldern, Updates und Zeigerinstrumenten
- To-do- und Einkaufslisten: eintragen und abhaken
- Kacheln anordnen: Reihenfolge, Breite und neue Zeilen, pro Benutzer gespeichert
- Warnungen unter „Gerade aktiv“
- Die ganze Licht-Kachel schaltet; Musik-Player per Wischen wechseln
- Optionales Farbthema für ganz Home Assistant
- Nutzt die volle Breite von Breitbild- und Ultrawide-Monitoren
- Die Home-Assistant-App unter Android nutzt standardmäßig die matte Darstellung ohne Flimmern (kein Weichzeichnen hinter den Karten); mit `effects: full` an der Karte kommt das Glas zurück
- Scrollen mit dem Finger schaltet und dimmt keine Lichter
- Eine Energie-Seite: aktueller Bezug, Verbrauch und Kosten für heute, 7 Tage, Monat und Jahr, Verlauf, Verteilung und Geräte (`energy_page: true`)
- Hintergrund Racing Green und eigene Farbe mit vorgeschlagener zweiter Farbe
- „Alle stoppen“ und „Alle stumm“ auf der Musikkarte; ein Music-Assistant-Player und die eigene Entität des Lautsprechers mit gleichem Namen werden automatisch zu einer Kachel; sonst zeigt `also:` bei einem `media`-Eintrag die zweite Entität eines Lautsprechers (z. B. Alexa neben Music Assistant), solange dort etwas anderes läuft
- Eine 3D-Grundrisskarte für Sweet-Home-3D-Dateien, umschaltbar auf die gerenderten Bilder
- Farbenblind-Modus (Blau und Orange, Warnungen mit Zeichen) und Modus mit hohem Kontrast

### Installation

**Mit HACS** (HACS muss installiert sein):

[![Futureshock in HACS öffnen](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=DaStivi&repository=futureshock-ha&category=plugin)

1. Auf den Knopf klicken und die Adresse deines Home Assistant bestätigen.
2. Das Repository hinzufügen und *Herunterladen* wählen.
3. Browser neu laden und die Karte `custom:futureshock-home-card` in eine Ansicht vom Typ *Panel* setzen.

Ohne den Knopf: HACS → ⋮ → Benutzerdefinierte Repositories → `https://github.com/DaStivi/futureshock-ha`, Typ *Dashboard*.

**Von Hand:**

1. Mit [Bun](https://bun.sh) bauen: `bun install && bun run build`
2. `dist/futureshock-home.js` nach `config/www/` kopieren
3. Einstellungen → Dashboards → ⋮ → Ressourcen → `/local/futureshock-home.js` als *JavaScript-Modul* hinzufügen
4. Die Karte `custom:futureshock-home-card` in eine Ansicht vom Typ *Panel* setzen

Flatwhite und Futureshock nicht gleichzeitig laden.

Eigene Produktfotos gehören nach `config/www/futureshock-ha/photos/`.

### Neue Optionen in diesem Fork

```yaml
type: custom:futureshock-home-card
plan: dashboard-wohnung          # url_path eines Dashboards; dessen erste Karte ist der Grundriss
camera_light: light.terrasse     # Knopf "Flutlicht" im Kamerabild
ha_theme: false                  # true färbt auch Seitenleiste und andere HA-Seiten ein
todos:
  - { entity: todo.einkaufsliste, name: Einkaufsliste }
panels:
  - title: Internet
    page: maint                  # maint = Wartung, security = Sicherheit, ohne = Übersicht
    gauges:
      - { name: Download, entity: sensor.download_kbs, max: sensor.download_max_kbit }
    items:
      - { name: Home Assistant, entity: sensor.ha_installiert, latest: sensor.ha_neueste }
  - title: Rauchmelder
    page: maint
    items:
      - { name: Flur, entity: sensor.melder_batterie, alarm: binary_sensor.melder_alarm, life: binary_sensor.melder_ende }
  - title: Türen
    page: security
    items:
      - { name: Haustür, entity: binary_sensor.haustuer, labels: { "on": Offen, "off": Zu }, bad: "on" }
alerts:
  - { entity: sensor.co2, name: CO2 Wohnzimmer, above: 1200 }
vacuum_battery: sensor.saugroboter_batterie
vacuum_suction: select.saugroboter_saugkraft
```

Die Seitenleiste unten erscheint, sobald eine Kachel `page: security` oder `page: maint` hat oder `plan` gesetzt ist.

Ohne `todos` bekommt jede To-do-Liste aus Home Assistant eine Kachel (versteckte und ausgeschlossene nicht). `todos: []` zeigt keine. Zum Anordnen den Paletten-Knopf rechts unten öffnen.

`ha_theme` merkt sich der Browser: Das Abschalten wirkt dort, sobald das Dashboard einmal neu geöffnet wurde.

Die Zeigerinstrumente erwarten die Datenrate in kB/s und die Leitungsrate in kbit/s.

Alle übrigen Optionen stammen von Flatwhite: siehe [Original-Dokumentation](docs/FLATWHITE.md) (englisch).

### Grundriss mit Sweet Home 3D

![Grundriss-Seite](docs/futureshock/floorplan-de.png)

<sub>Der Plan in diesem Bild ist eine einfache Zeichnung zur Veranschaulichung, kein Rendering.</sub>

Ein Weg zu einem Grundriss, dessen Lichter Home Assistant folgen, ist [Sweet Home 3D](https://www.sweethome3d.com) (kostenlos) mit dem [Home Assistant Floor Plan Plugin](https://github.com/shmuelzon/home-assistant-floor-plan) von shmuelzon:

1. Die Wohnung in Sweet Home 3D nachbauen.
2. Das Plugin von der [Release-Seite](https://github.com/shmuelzon/home-assistant-floor-plan/releases) laden und durch Öffnen der `.sh3p`-Datei installieren.
3. Jede Lampe im Modell nach ihrer Entität in Home Assistant benennen, z. B. `light.wohnzimmer`. Verwendet werden nur sichtbare Lampen mit mehr als 0 % Leistung.
4. Im Menü **Tools → Home Assistant Floor Plan** starten. Das Plugin rendert die Bilder und erzeugt `floorplan.yaml`.
5. Die Bilder nach `config/www/` kopieren (die Pfade müssen zu denen im YAML passen).
6. Ein eigenes Dashboard anlegen, z. B. mit der URL `dashboard-grundriss`, und das YAML als **erste Karte** einfügen (eine `picture-elements`-Karte).
7. In der Futureshock-Karte `plan: dashboard-grundriss` setzen.

Sind die Bilder transparent, scheint der Seitenhintergrund durch.

#### 3D und Bilder auf derselben Seite

Die 3D-Karte (unten) in ein eigenes Dashboard setzen, z. B. `dashboard-3d`, und in der Futureshock-Karte `plan_3d: dashboard-3d` eintragen. Ist zusätzlich `plan` gesetzt, bekommt die Grundriss-Seite einen Schalter: **3D** oder **Bilder** (die gerenderten Bilder als Rückfall). Die Wahl merkt sich der Browser; Geräte ohne WebGL starten mit den Bildern. Ohne `plan` zeigt die Seite nur den 3D-Plan.

### 3D-Plan (`futureshock-3d-card`)
Eine zweite, eigene Datei (`futureshock-3d.js`), die dein Zuhause direkt aus einer gespeicherten Sweet-Home-3D-Datei zeigt: Wände, Türen, Fenster, Böden und Möbel, mit Maus oder Finger drehbar, nach Etagen, mit abgesenkten Wänden.

Installation: `futureshock-3d.js` aus dem Release (oder `dist/` nach dem Bauen) nach `config/www/` kopieren und `/local/futureshock-3d.js` als *JavaScript-Modul* unter den Ressourcen hinzufügen.

Gib einer Lampe oder einem anderen Objekt in Sweet Home 3D die Entitäts-ID als Namen (`light.kueche`) oder ordne Namen über `entities` zu. Lampen leuchten mit Helligkeit und Farbe; Tippen schaltet, langes Drücken öffnet die Details.

```yaml
type: custom:futureshock-3d-card
file: /local/plan-schwer-zu-erraten.sh3d
height: calc(100vh - 80px)
# background: '#1d1f27'   # Standard: durchsichtig
entities:
  Stehlampe: light.stehlampe
```
Dateien unter `/local` sind ohne Anmeldung abrufbar, gib dem Plan daher einen schwer zu erratenden Namen. Die Darstellung nutzt [three.js](https://threejs.org) (MIT) und [fflate](https://github.com/101arrowz/fflate) (MIT).

## Energie-Seite

Die Tagesansicht zeigt die letzten 24 Stunden; ihr Verlauf lässt sich eine Woche zurückschieben.

Fällt ein Zähler aus, bleibt sein letzter Wert grau stehen.

```yaml
energy_page: true
```

Zähler, Preis, Kosten, Solar und Geräte kommen aus dem Energie-Dashboard von Home Assistant. Für die Live-Werte braucht es neben jedem Energiesensor einen Leistungssensor. Eigene Auswahl:

```yaml
energy_page:
  power:                             # Zähler; auch nur die Entität möglich
    - { entity: sensor.zaehler_leistung, name: Hauptzähler }
  max_watts: 6000                    # Vollausschlag der Anzeige
  devices:                           # ersetzt die Geräte aus dem Energie-Dashboard
    - { name: PC, energy: sensor.pc_energie, power: sensor.pc_leistung }
```

Liefert der Preissensor die kommenden Preise mit (EPEX Spot, Attribut `data`), zeigt eine Preiskarte sie Stunde für Stunde samt den günstigsten drei Stunden, die noch kommen.

## Licence / Lizenz

[MIT](LICENSE). Original work / Originalwerk © 2026 Fabio Petriccione.
