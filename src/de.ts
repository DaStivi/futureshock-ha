// German. Covers what this household's cards show; anything missing stays English.
const raw = `
Drawing now=Aktueller Bezug|Consumption=Verbrauch|Over time=Verlauf|Last value=Letzter Wert|Electricity price=Strompreis|Cheapest 3 hours=Günstigste 3 Stunden|Where it went=Verteilung|Devices=Geräte|Today=Heute|7 days=7 Tage|Month=Monat|Year=Jahr|Used=Verbraucht|Cost=Kosten|Average price=Ø Preis|Solar=Solar|Fed in=Eingespeist|Highest=Höchstwert|Everything else=Alles andere|Set up the Energy dashboard in Home Assistant first.=Richte zuerst das Energie-Dashboard in Home Assistant ein.
Unavailable=Nicht verfügbar|Off=Aus|On=Ein|Home=Zuhause|Rooms=Räume|Room=Raum|Lights=Licht|Listening=Musik|Coffee=Kaffee|Car=Auto|Cars=Autos|Robot vacuum=Saugroboter|Vacuum=Saugen|Electricity=Strom|Energy=Energie|Weather=Wetter|Network=Netzwerk|Camera=Kamera|Cameras=Kameras
Happening now=Gerade aktiv|All quiet=Alles ruhig|Quiet=Ruhig|All lights are off=Alle Lichter sind aus|All lights on=Alle Lichter ein|No lights on=Kein Licht an|Customise=Anpassen|Customising=Anpassen läuft|Done=Fertig|Cancel=Abbrechen|Close=Schließen|Confirm=Bestätigen|Discard=Verwerfen|Discard changes?=Änderungen verwerfen?|Keep editing=Weiter bearbeiten
Appearance=Darstellung|Change appearance=Darstellung ändern|Close appearance settings=Darstellungs-Einstellungen schließen|Automatic (Home Assistant)=Automatisch (Home Assistant)|Auto=Auto|Name=Name|Icon=Symbol|Hide=Ausblenden|Show=Anzeigen|Copy=Kopieren|Copied=Kopiert|Download=Herunterladen|Earlier=Früher|Later=Später
Day=Tag|Week=Woche|Month=Monat|Night=Nacht|Live=Live|NOW=JETZT|Now=Jetzt|Next hours=Nächste Stunden|Next days=Nächste Tage|Hour by hour=Stündlich|Day by day=Täglich
Battery=Akku|Charging=Lädt|Charge port=Ladeanschluss|Climate=Klima|Climate on=Klima an|Lock=Verriegeln|Locked=Verriegelt|Unlocked=Offen|Away=Unterwegs|Asleep=Schläft|Awake=Wach|Ready=Bereit|Finished=Fertig|Finish=Ende|Cleaning=Reinigt|Cleaning mode=Reinigungsmodus|Clean all=Alles reinigen|Dock=Station|Docked=In der Station
Good morning=Guten Morgen|Good afternoon=Guten Tag|Good evening=Guten Abend
Clear=Klar|Clear night=Klare Nacht|Cloudy=Bewölkt|Fog=Nebel|Heavy rain=Starkregen|Hail=Hagel|Humidity=Luftfeuchtigkeit|Sunny=Sonnig|Partly cloudy=Teils bewölkt|Rain=Regen|Snow=Schnee|Sleet=Schneeregen|Thunder=Gewitter|Thunderstorms=Gewitter|Severe weather=Unwetter|Windy=Windig|Wind=Wind|UV index=UV-Index
Disconnected=Getrennt|Error=Fehler|Failed=Fehlgeschlagen|Checking…=Prüfe…|Check the Home Assistant connection=Verbindung zu Home Assistant prüfen|Home Assistant is disconnected. Controls are unavailable.=Home Assistant ist getrennt. Steuerung nicht möglich.|Could not read the energy statistics.=Energiestatistik nicht lesbar.
No readings for this day.=Keine Werte für diesen Tag.|No readings for this period.=Keine Werte für diesen Zeitraum.|Drag to reorder=Ziehen zum Sortieren|Edit, or hold and drag to reorder=Bearbeiten, oder halten und ziehen
Powered off=Ausgeschaltet|Returning=Fährt zurück|Stopped=Gestoppt|Current album artwork=Albumcover|lights on=Lichter an|Tap again to turn all off=Nochmal tippen: alles aus|Play / pause=Start / Pause
Room lights=Licht im Raum|Overview=Übersicht|Overview always comes first=Übersicht steht immer vorne|Overview only=Nur Übersicht|Show in room=Im Raum zeigen|Show in the room bar=In der Raumleiste zeigen|Position in the room bar=Position in der Raumleiste|Use an icon name like mdi:sofa=Symbolname wie mdi:sofa verwenden
Not connected to Home Assistant=Nicht mit Home Assistant verbunden|This dashboard is kept in YAML=Dieses Dashboard wird in YAML gepflegt|Saving…=Speichert…
Devices assigned to this room will appear as we add them.=Geräte dieses Raums erscheinen hier.|Nothing to control here yet=Hier gibt es noch nichts zu steuern|Nothing connected here yet=Noch nichts verbunden|Nothing playing=Keine Wiedergabe|Player is off=Player ist aus|Playing=Spielt|Open player=Player öffnen|Open weather=Wetter öffnen|Open weather details=Wetterdetails öffnen
Previous track=Vorheriger Titel|Next track=Nächster Titel|Pause playback=Pause|Resume playback=Fortsetzen|Speaker=Lautsprecher|Speaker volume=Lautstärke|Volume=Lautstärke|Mute=Stumm|Unmute=Ton an|Pause=Pause|Play=Start
Time of day=Tageszeit|Switch to dark mode=Dunkel schalten|Switch to light mode=Hell schalten|Confirm: turn all lights off=Bestätigen: alle Lichter aus|Turn all lights off=Alle Lichter aus
That control did not respond. Please try again.=Keine Reaktion. Bitte nochmal.|That light did not respond. Please try again.=Das Licht hat nicht reagiert. Bitte nochmal.|The climate device did not respond. Please try again.=Das Klimagerät hat nicht reagiert. Bitte nochmal.
Vacuum cleaning=Saugroboter reinigt|Vacuum heading home=Saugroboter fährt zurück|Vacuum needs help=Saugroboter braucht Hilfe|Vacuum paused=Saugroboter pausiert|Door open=Tür offen|Door closed=Tür zu
Period=Zeitraum|Peak=Spitze|Try again=Nochmal versuchen|Today=Heute|Yesterday=Gestern|Tomorrow=Morgen|No reading=Kein Wert|no reading=kein Wert|All day=Ganztägig|Calendar=Kalender|Waste=Müll
Select a weather entity.=Wetter-Entität wählen.|Grid import=Netzbezug|Grid imported=Netzbezug|Grid exported=Einspeisung|Solar=Solar|Home consumption=Hausverbrauch|Power now=Leistung jetzt|Power=Leistung
Charge=Laden|Charged=Geladen|Clear selection=Auswahl löschen|Deep=Gründlich|Engine on=Motor an|Flash=Lichthupe|Frunk=Frunk|Heading home=Fährt zurück|Heat=Heizen|Heat to=Heizen auf|Heating=Heizt|Cool=Kühlen|Cooling=Kühlt|Cool to=Kühlen auf|Cabin=Innenraum|Idle=Bereit|Intensive=Intensiv|Light=Licht|Limit=Limit|Lock state unknown=Schloss unbekannt
Needs attention=Braucht Hilfe|Not available=Nicht verfügbar|Not plugged in=Nicht angesteckt|Plugged in, not charging=Angesteckt, lädt nicht|Not reporting=Keine Daten|Offline=Offline|Online=Online|Outside=Außen|Parked=Geparkt|Paused=Pausiert|Port open=Klappe offen|Quick=Schnell|Range=Reichweite|Resume=Fortsetzen|Route=Route|Running=Läuft
Sending…=Sende…|Sentry=Wächter|Sentry on=Wächter an|Standard=Standard|Standby=Standby|Start=Start|Starting=Startet|Stop=Stopp|Suction=Saugkraft|Tap again=Nochmal tippen|Tap again to open the frunk=Nochmal tippen: Frunk öffnen|Tap again to stop charging=Nochmal tippen: Laden stoppen|Tap again to unlock=Nochmal tippen: entriegeln|Tap to stop=Zum Stoppen tippen|Temperature=Temperatur
Turbo=Turbo|Unknown=Unbekannt|Update available=Update verfügbar|Vehicle=Fahrzeug|Wake=Aufwecken|Water=Wasser|unknown error=unbekannter Fehler|Last reported charging=Zuletzt: lädt|cooling target=Kühlziel|heating target=Heizziel|Motion=Bewegung
`;
const added = `
Stop all=Alle stoppen|Mute all=Alle stumm|Unmute all=Ton wieder an|Not every speaker answered.=Nicht jeder Lautsprecher hat reagiert.
Racing green=Racing Green|Own colour=Eigene Farbe|Colour-blind mode=Farbenblind-Modus|High contrast=Hoher Kontrast|Primary colour=Hauptfarbe|Second colour=Zweite Farbe|Suggestions=Vorschläge|Suggestion=Vorschlag
Floor plan=Grundriss|Security=Sicherheit|Maintenance=Wartung|Floor plan view=Ansicht des Grundrisses|Pictures=Bilder|Loading floor plan…=Lade Grundriss…|The floor plan could not be loaded.=Grundriss konnte nicht geladen werden.|Floodlight=Flutlicht|Replace=Tauschen|weak signal=Funk schwach|new=neu
Arrange cards=Kacheln anordnen|New row=Neue Zeile|Width=Breite|Default width=Breite: Standard|Narrow (⅓)=Schmal (⅓)|Half (½)=Halb (½)|Wide (⅔)=Breit (⅔)|Full row=Ganze Zeile|Move earlier=Nach vorne|Move later=Nach hinten|Reset=Zurücksetzen|Reset the layout of this page=Anordnung dieser Seite zurücksetzen|Done=Fertig|Camera=Kamera|Weather=Wetter|TV=TV
New item …=Neuer Eintrag …|New item=Neuer Eintrag|Add=Hinzufügen|This list is not available.=Liste nicht verfügbar.|The list could not be loaded.=Liste konnte nicht geladen werden.|That did not work.=Das hat nicht geklappt.|open=offen|All done=Alles erledigt|Completed=Erledigt
`;
const words: Record<string, string> = {};
for (const pair of (raw + added).split(/[|\n]/)) { const i = pair.indexOf('='); if (i > 0) words[pair.slice(0, i)] = pair.slice(i + 1); }

const w = (s: string) => words[s] ?? s;
const n1 = (n: string, one: string, many: string) => `${n} ${n === '1' ? one : many}`;
const patterns: [RegExp, (...p: string[]) => string][] = [
  [/^Good (morning|afternoon|evening)(, .+)?\.$/, (_, p, name) => `${w('Good ' + p)}${name || ''}.`],
  [/^(\d+) (?:light is|lights are) on$/, (_, n) => n1(n, 'Licht ist an', 'Lichter sind an')],
  [/^(\d+) (?:lights?)? ?on$/, (_, n) => n1(n, 'Licht an', 'Lichter an')],
  [/^(\d+) lights?, all off$/, (_, n) => `${n1(n, 'Licht', 'Lichter')}, alles aus`],
  [/^(\d+) of (\d+) lights on$/, (_, a, b) => `${a} von ${b} Lichtern an`],
  [/^(\d+) lights?$/, (_, n) => n1(n, 'Licht', 'Lichter')],
  [/^(\d+) active$/, (_, n) => `${n} aktiv`],
  [/^(\d+) (?:speaker or screen|speakers and screens)$/, (_, n) => `${n} Player`],
  [/^(\d+) (?:door or gate|doors and gates)$/, (_, n) => n1(n, 'Tür/Tor', 'Türen/Tore')],
  [/^(\d+) covers?$/, (_, n) => n1(n, 'Rollo', 'Rollos')],
  [/^Turn (on|off) (?:the light|all lights) in (.+)$/, (_, s, room) => `Licht in ${room} ${s === 'on' ? 'einschalten' : 'ausschalten'}`],
  [/^Turn (.+) (on|off)$/, (_, name, s) => `${name} ${s === 'on' ? 'einschalten' : 'ausschalten'}`],
  [/^Open (.+)$/, (_, x) => `${x} öffnen`],
  [/^Close (.+)$/, (_, x) => `${x} schließen`],
  [/^Pause (.+)$/, (_, x) => `${x} pausieren`],
  [/^Edit (.+)$/, (_, x) => `${x} bearbeiten`],
  [/^(Show|Hide) (.+)$/, (_, v, x) => `${x} ${v === 'Show' ? 'anzeigen' : 'ausblenden'}`],
  [/^(.+) door open$/, (_, x) => `Tür offen · ${x}`],
  [/^(.+) charging$/, (_, x) => `${x} lädt`],
  [/^(.+) playing$/, (_, x) => `${x} spielt`],
  [/^(.+) brightness$/, (_, x) => `Helligkeit ${x}`],
  [/^Weather: (.+), (.+)$/, (_, t, c) => `Wetter: ${t}, ${w(c)}`],
  [/^Battery (\d+%)$/, (_, n) => `Akku ${n}`],
  [/^Charge limit (.+)$/, (_, v) => `Ladelimit ${v}`],
  [/^limit (\d+%)$/, (_, v) => `Limit ${v}`],
  [/^full at (.+)$/, (_, v) => `voll um ${v}`],
  [/^Cabin (-?\d.*)$/, (_, v) => `Innen ${v}`],
  [/^Outside (-?\d.*)$/, (_, v) => `Außen ${v}`],
  [/^as of (.+)$/, (_, v) => `Stand ${v}`],
  [/^Last update (.+)$/, (_, v) => `Letzte Meldung ${toGerman(v)}`],
  [/^(\d+)h ago$/, (_, n) => `vor ${n} h`],
  [/^(\d+)d ago$/, (_, n) => `vor ${n} T`],
  [/^(\d+) min ago$/, (_, n) => `vor ${n} min`],
  [/^(.+): waiting for the car$/, (_, a) => `${w(a)}: warte auf das Auto`],
  [/^(Heating|Cooling|Heat|Cool|Drying|Dry|Fan|Auto) to (.+)$/, (_, v, t) => `${({ Heating: 'Heizt', Cooling: 'Kühlt', Heat: 'Heizen', Cool: 'Kühlen', Drying: 'Trocknet', Dry: 'Trocknen', Fan: 'Lüften', Auto: 'Auto' } as Record<string, string>)[v]} auf ${t}`],
  [/^(Lower|Raise) (.+) (temperature|heating target|cooling target)$/, (_, d, name) => `${name}: Temperatur ${d === 'Lower' ? 'senken' : 'erhöhen'}`],
  [/^(.+): (.+)\. Change to (.+)$/, (_, k, v, next) => `${w(k)}: ${w(v)}. Wechseln zu ${w(next)}`],
  [/^(.+), selected$/, (_, x) => `${x}, ausgewählt`],
  [/^(.+) detected$/, (_, x) => `Erkannt: ${x}`],
];
export function toGerman(value: string): string {
  if (words[value] !== undefined) return words[value];
  if (value.includes(' · ')) return value.split(' · ').map(toGerman).join(' · ');
  for (const [re, fn] of patterns) { const m = value.match(re); if (m) return fn(...(m as unknown as string[])); }
  return value;
}
