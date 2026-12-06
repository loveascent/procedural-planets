import { t } from '../../i18n';

// Bausteine mit Version: JEDE Änderung an Verhalten oder Bild steht hier, mit Häkchen (an/aus) und/oder Versionswahl.
// Regel (AENDERUNGEN.md, Hook): neue Änderung = neue Version in dieser Liste; die alte Version bleibt unverändert wählbar.
// standard = Live-Stand bei Einführung dieser Liste (06.12.2026), damit sich beim Einführen nichts ändert.
// abgenommen = vom Auftraggeber bestätigt; alles andere steht im Menü als „ungeprüft“.
//   id       Name des Bausteins
//   an       Schlüssel in S für das Häkchen (fehlt = immer an)
//   ver      Schlüssel in S für die Versionswahl (fehlt = es gibt nur eine Version)
//   sec      Menü-Abschnitt (menue/regler.js), in dem Häkchen und Version stehen
//   versionen  [Kennung, Nummer, Datum, Commit, abgenommen, Text]
//   verlauf  was wann ohne eigene Version geändert wurde (nachgetragen)
export const bausteineV = () => [
  { id: 'wellen', an: 'modWaves', sec: 'modules',
    versionen: [['v1', 'v1', '06.10.', 'e7b385d (v0.8.0)', true, t('Wellen und Glitzer auf dem Meer', 'Waves and glint on the sea')]],
    verlauf: t('24.10. (4d772b4) ohne Auftrag ausgeschaltet („flackerten“); 06.12. wieder an', '24.10. (4d772b4) switched off unasked; 06.12. on again') },
  { id: 'wolken', an: 'modClouds', sec: 'modules', versionen: [['v1', 'v1', '06.10.', 'e7b385d (v0.8.0)', true, '']] },
  { id: 'atmo', an: 'modAtmo', sec: 'modules', versionen: [['v1', 'v1', '06.10.', 'e7b385d (v0.8.0)', true, '']] },
  { id: 'schatten', an: 'modShadows', sec: 'modules', versionen: [['v1', 'v1', '06.10.', 'e7b385d (v0.8.0)', true, '']] },
  { id: 'drehen', an: 'rotate', sec: 'motion', versionen: [['v1', 'v1', '06.10.', 'e7b385d (v0.8.0)', true, '']] },
  { id: 'bremse', name: t('Drehung bremsen beim Zoomen', 'Slow spin when zoomed'), ver: 'verBremse', sec: 'motion', versionen: [
    ['v08', 'v1', '06.10.', 'e7b385d (v0.8.0)', true, t('Drehung bremst nach Abstand zur Kugel', 'spin slows by distance to the sphere')],
    ['v0612', 'v2', '06.12.', 'd9e404c', false, t('bremst nach Abstand zum Gelände, Stillstand am Boden (bestellt)', 'slows by distance to the terrain, stop at the ground (ordered)')]] },
  { id: 'ziehen', name: t('Ziehen mit der Maus', 'Mouse drag'), ver: 'verZiehen', sec: 'motion', versionen: [
    ['v08', 'v1', '06.10.', 'e7b385d (v0.8.0)', true, t('Ziehen dreht den Planeten, Tempo nach Abstand zur Kugel', 'drag turns the planet, speed by distance to the sphere')],
    ['v2611', 'v2', '26.11.', '886574c', false, t('Tempo nach Abstand zum Gelände, Ziehen in Blickrichtung, rechte Maustaste/Umschalt = umsehen (nicht bestellt)', 'speed by distance to the terrain, drag along view, right button/shift = look around (not ordered)')]] },
  { id: 'blickReset', an: 'blickReset', sec: 'motion',
    versionen: [['v1', 'v1', '06.12.', '5f97fba', false, t('Umsehen-Winkel im Orbit auf 0 (nur mit Ziehen v2)', 'look-around angle reset in orbit (only with drag v2)')]] },
  { id: 'kippen', an: 'kippen', sec: 'motion',
    versionen: [['v1', 'v1', '27.11.', 'b36e064', false, t('Blick kippt am Boden zum Horizont', 'view tilts to the horizon near the ground')]] },
  { id: 'stillstand', an: 'stillstand', sec: 'grafik',
    versionen: [['v1', 'v1', '24.10.', '4d772b4', false, t('Kein Neuzeichnen, wenn sich das Bild nicht ändert (aus = wie v0.8: jedes Bild zeichnen)', 'no redraw when the image does not change (off = as v0.8)')]] },
  { id: 'stau', an: 'stau', sec: 'grafik',
    versionen: [['v1', 'v1', '27.11.', 'b36e064', false, t('Rückstau-Bremse: kein neues Bild, solange die Grafikkarte 2 Bilder im Rückstand ist (aus = wie v0.8)', 'backlog brake (off = as v0.8)')]] },
  { id: 'frustum', an: 'frustum', sec: 'grafik', versionen: [['v1', 'v1', '27.11.', 'b36e064', false, '']] },
  { id: 'cache', an: 'hoeheCache', sec: 'grafik', versionen: [['v1', 'v1', '05.12.', 'cfa16a7', false, '']],
    verlauf: t('05.12. Standard an, 06.12. Standard aus (nicht bestellt)', '05.12. default on, 06.12. default off') },
  { id: 'boden', an: 'boden', sec: 'grafik', versionen: [['v1', 'v1', '27.11.', 'b36e064', true, t('Zoom bis Augenhöhe (bestellt)', 'zoom to eye height (ordered)')]] },
  { id: 'nahOkt', an: 'nahOkt', sec: 'grafik', versionen: [['v1', 'v1', '27.11.', 'b36e064', false, '']] },
  { id: 'meerNah', an: 'meerWellen', sec: 'grafik', versionen: [['v1', 'v1', '26.11.', 'f42bc1c', false, t('Gerstner-Wellen am Boden (zweite Wellenebene)', 'Gerstner waves near the ground (second wave layer)')]],
    verlauf: t('26.11. entfernt (758bb10), 06.12. zurück, 06.12. Standard aus', 'removed 26.11., back and default off 06.12.') },
  { id: 'spieler', an: 'spieler', sec: 'grafik', versionen: [['v1', 'v1', '27.11.', 'b36e064', false, t('Spielball, Taste B', 'player ball, key B')]],
    verlauf: t('05.12. Pfeiltasten + Auto-Start (cfa16a7), 06.12. Auto-Start entfernt (nicht bestellt)', '05.12. arrows + auto start, 06.12. auto start removed') },
  { id: 'gras', an: 'gras', sec: 'grafik', versionen: [['v1', 'v1', '27.11.', 'b36e064', false, '']] },
];

// Standardwerte der neuen Schalter und Versionswahlen (zustand.js). Live-Stand vom 06.12.2026.
export const BAUSTEINE_V_STANDARD = { verBremse: 'v0612', verZiehen: 'v2611', blickReset: true, kippen: true, stillstand: true, stau: true };

const vText = (v) => `${v[1]} · ${v[2]} · ${v[3]} · ${v[4] ? t('abgenommen', 'accepted') : t('ungeprüft', 'unchecked')}`;

// Häkchen und Versionen in die Menü-Abschnitte einhängen: vorhandene Häkchen bekommen Version, Datum und Stand in den Namen,
// fehlende Häkchen und alle Versionswahlen kommen dazu.
export function versionenEinhaengen(secs) {
  for (const b of bausteineV()) {
    const sec = secs.find((s) => s.id === b.sec);
    if (!sec) continue;
    const info = (v) => [v[5], b.verlauf].filter(Boolean).join(' – ');
    if (b.an) {
      let it = sec.items.find((i) => i.k === b.an) ?? secs.flatMap((s) => s.items).find((i) => i.k === b.an);
      if (!it) { it = { k: b.an, type: 'check', label: b.versionen[0][5] || b.id }; sec.items.push(it); }
      if (!b.ver) {
        const v = b.versionen[b.versionen.length - 1];
        it.label = `${it.label} · ${vText(v)}`;
        const h = info(v);
        if (h) it.help = it.help ? `${it.help} (${h})` : h;
      }
    }
    if (b.ver) {
      sec.items.push({ k: b.ver, type: 'select', label: `${b.name ?? b.id}: ${t('Version', 'version')}`,
        opts: b.versionen.map((v) => [v[0], `${vText(v)} – ${v[5]}`]),
        help: t('Jede Version ist der Code von damals, unverändert. Umschalten zum Vergleichen.', 'Each version is the code of its time, unchanged. Switch to compare.') });
    }
  }
  return secs;
}
