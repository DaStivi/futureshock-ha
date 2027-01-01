# Futureshock

[English](README.md) | **Deutsch**

Ein Fork von [Flatwhite](https://github.com/flatwhiteflow/flatwhite-ha) von Fabio Petriccione (MIT), einer Dashboard-Karte für Home Assistant. Futureshock ergänzt eine deutsche Oberfläche sowie weitere Seiten und Kacheln. Es gehört nicht zum Originalprojekt.

![Übersicht](docs/futureshock/overview-de.png)

| Wartung | Sicherheit | Kacheln anordnen |
|---|---|---|
| ![Wartung](docs/futureshock/maintenance-de.png) | ![Sicherheit](docs/futureshock/security-de.png) | ![Kacheln anordnen](docs/futureshock/arrange-de.png) |

<sub>Alle Bildschirmfotos zeigen erfundene Testdaten.</sub>

## Was ist anders

- Deutsche Oberfläche, zusätzlich zu Englisch, Französisch und Niederländisch (folgt der Sprache von Home Assistant)
- Seiten für Grundriss, Sicherheit und Wartung
- Kacheln mit Sensorwerten, Schaltern, Links, Rauchmeldern, Updates und Zeigerinstrumenten
- To-do- und Einkaufslisten: eintragen und abhaken
- Kacheln anordnen: Reihenfolge, Breite und neue Zeilen, pro Benutzer gespeichert
- Warnungen unter „Gerade aktiv“
- Die ganze Licht-Kachel schaltet; Musik-Player per Wischen wechseln
- Optionales Farbthema für ganz Home Assistant
- Nutzt die volle Breite von Breitbild- und Ultrawide-Monitoren
- Hintergrund Racing Green und eigene Farbe mit vorgeschlagener zweiter Farbe
- „Alle stoppen“ und „Alle stumm“ auf der Musikkarte; ein Music-Assistant-Player und die eigene Entität des Lautsprechers mit gleichem Namen werden automatisch zu einer Kachel; sonst zeigt `also:` bei einem `media`-Eintrag die zweite Entität eines Lautsprechers (z. B. Alexa neben Music Assistant), solange dort etwas anderes läuft
- Farbenblind-Modus (Blau und Orange, Warnungen mit Zeichen) und Modus mit hohem Kontrast

## Installation

**HACS** (braucht ein veröffentlichtes Release in diesem Repository): HACS → ⋮ → Benutzerdefinierte Repositories → `https://github.com/DaStivi/futureshock-ha`, Typ *Dashboard* → *Futureshock* herunterladen.

**Von Hand:**

1. Mit [Bun](https://bun.sh) bauen: `bun install && bun run build`
2. `dist/futureshock-home.js` nach `config/www/` kopieren
3. Einstellungen → Dashboards → ⋮ → Ressourcen → `/local/futureshock-home.js` als *JavaScript-Modul* hinzufügen
4. Die Karte `custom:futureshock-home-card` in eine Ansicht vom Typ *Panel* setzen

Flatwhite und Futureshock nicht gleichzeitig laden.

Eigene Produktfotos gehören nach `config/www/futureshock-ha/photos/`.

## Neue Optionen in diesem Fork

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

## Grundriss mit Sweet Home 3D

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

## Lizenz

[MIT](LICENSE). Originalwerk © 2026 Fabio Petriccione.

## 3D-Plan (`futureshock-3d-card`)
Eine zweite, eigene Datei (`futureshock-3d.js`), die dein Zuhause direkt aus einer gespeicherten Sweet-Home-3D-Datei zeigt: Wände, Türen, Fenster, Böden und Möbel, mit Maus oder Finger drehbar, nach Etagen, mit abgesenkten Wänden.

Gib einer Lampe oder einem anderen Objekt in Sweet Home 3D die Entitäts-ID als Namen (`light.kueche`) oder ordne Namen über `entities` zu. Lampen leuchten mit Helligkeit und Farbe; Tippen schaltet, langes Drücken öffnet die Details.

```yaml
type: custom:futureshock-3d-card
file: /local/plan-schwer-zu-erraten.sh3d
height: calc(100vh - 80px)
entities:
  Stehlampe: light.stehlampe
```
Dateien unter `/local` sind ohne Anmeldung abrufbar, gib dem Plan daher einen schwer zu erratenden Namen. Die Darstellung nutzt [three.js](https://threejs.org) (MIT) und [fflate](https://github.com/101arrowz/fflate) (MIT).
