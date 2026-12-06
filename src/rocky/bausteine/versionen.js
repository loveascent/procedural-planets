import { t } from '../../i18n';

// Bausteine: JEDES Modul steht hier mit Häkchen (an/aus), Versionsnummer (durchschaltbar, wenn es mehrere Codestände gibt) und seinen Reglern.
// Menüregel: alle Häkchen und Versionen stehen im Abschnitt „Module an/aus“; die Regler eines Moduls erscheinen in ihrem Abschnitt nur, wenn es an ist.
// Regel (AENDERUNGEN.md, Hook): neue Änderung = neue Version in dieser Liste; die alte Version bleibt unverändert wählbar.
// standard = Live-Stand bei Einführung dieser Liste (06.12.2026). abgenommen = vom Auftraggeber bestätigt, sonst „ungeprüft“.
//   an       Schlüssel in S für das Häkchen (fehlt = kein Häkchen, z. B. reine Versionswahl)
//   wert     Module, die bisher über einen Wert an waren (> 0): das Häkchen setzt diese Werte auf 0 bzw. zurück (reaktion.js)
//   aktiv    statt Häkchen: wann das Modul an ist (Flüsse: Auswahl „aus“)
//   ver      Schlüssel in S für die Versionswahl
//   regler   Schlüssel der Regler des Moduls (nur sichtbar, wenn an)
//   versionen  [Kennung, Nummer, Datum, Commit, abgenommen, Text]
//   verlauf  was wann ohne eigene Version geändert wurde (nachgetragen)
const V08 = (text = '') => ['v1', 'v1', '06.10.', 'e7b385d (v0.8.0)', true, text];
export const bausteineV = () => [
  { id: 'wellen', an: 'modWaves', regler: ['waves'], versionen: [V08(t('Wellen und Glitzer auf dem Meer', 'Waves and glint on the sea'))],
    verlauf: t('24.10. (4d772b4) ohne Auftrag ausgeschaltet („flackerten“); 06.12. wieder an', '24.10. (4d772b4) switched off unasked; 06.12. on again') },
  { id: 'brandung', an: 'modBrandung', wert: ['foam'], regler: ['foam'], name: t('Brandung', 'Surf'), versionen: [V08()],
    verlauf: t('26.11. (f42bc1c) Schaum mit Meer nah gekoppelt, wirkt nur mit „Meer nah“', '26.11. coupled to near sea') },
  { id: 'wolken', an: 'modClouds', regler: ['cover', 'cloudOpO', 'cloudOp', 'cloudH', 'wind', 'cloudShadow'], versionen: [V08()] },
  { id: 'atmo', name: t('Atmosphäre', 'Atmosphere'), an: 'modAtmo', ver: 'verAtmo', regler: ['atmo', 'thick', 'haze'], versionen: [
    V08(t('Original', 'original')),
    ['v2', 'v2', '26.11.', '886574c', false, t('Luft endet am Gelände (Bodennähe)', 'air ends at the terrain (ground level)')],
    ['v3', 'v3', '27.11.', 'fde78c1', false, t('Strahlschritte nach Streckenlänge (schneller am Boden, heute)', 'ray steps by path length (today)')]] },
  { id: 'saum', an: 'modRim', regler: ['rimStr'], versionen: [V08()] },
  { id: 'schatten', an: 'modShadows', regler: ['shadows'], versionen: [V08()] },
  { id: 'bloom', an: 'modBloom', regler: ['bloom'], versionen: [V08()] },
  { id: 'flare', an: 'modFlare', regler: ['flare'], versionen: [V08()] },
  { id: 'himmel', an: 'modHimmel', wert: ['nebula', 'stars'], regler: ['nebula', 'mwWidth', 'mwCore', 'mwDust', 'mwHii', 'stars'], name: t('Milchstraße & Sterne', 'Milky Way & stars'), versionen: [V08()] },
  { id: 'wasser', an: 'modWaterBody', versionen: [V08()] },
  { id: 'eis', an: 'modIce', versionen: [V08()] },
  { id: 'kavitaet', an: 'modCavity', versionen: [V08()] },
  { id: 'gebirge', an: 'modMountains', versionen: [V08()] },
  { id: 'sonne', an: 'modSun', versionen: [V08()] },
  { id: 'vulkane', an: 'volcanoOn', regler: ['volcanoes', 'volcanoType'], versionen: [V08()] },
  { id: 'fluesse', aktiv: (S) => S.rivers !== 0, regler: ['riverAmount'], versionen: [] },
  { id: 'erosion', an: 'modErosion', wert: ['erosion'], regler: ['erosion'], name: t('Erosion', 'Erosion'), versionen: [V08()] },
  { id: 'terrassen', an: 'modTerrassen', wert: ['terrace'], regler: ['terrace'], name: t('Terrassen', 'Terraces'), versionen: [V08()] },
  { id: 'feindetail', an: 'modFeindetail', wert: ['detail'], regler: ['detail'], name: t('Feindetail', 'Fine detail'), versionen: [V08()] },
  { id: 'relief', an: 'modRelief', wert: ['relief'], regler: ['relief', 'bump'], name: t('Relief', 'Relief'), versionen: [V08()] },
  { id: 'drehen', an: 'rotate', regler: ['spin', 'spinZoom'], versionen: [V08()] },
  { id: 'bremse', name: t('Drehung bremsen beim Zoomen', 'Slow spin when zoomed'), ver: 'verBremse', versionen: [
    V08(t('Drehung bremst nach Abstand zur Kugel', 'spin slows by distance to the sphere')),
    ['v0612', 'v2', '06.12.', 'd9e404c', false, t('bremst nach Abstand zum Gelände, Stillstand am Boden (bestellt)', 'slows by distance to the terrain, stop at the ground (ordered)')]].map((v) => (v[0] === 'v1' ? ['v08', ...v.slice(1)] : v)) },
  { id: 'ziehen', name: t('Ziehen mit der Maus', 'Mouse drag'), ver: 'verZiehen', versionen: [
    ['v08', 'v1', '06.10.', 'e7b385d (v0.8.0)', true, t('Ziehen dreht den Planeten, Tempo nach Abstand zur Kugel', 'drag turns the planet, speed by distance to the sphere')],
    ['v2611', 'v2', '26.11.', '886574c', false, t('Tempo nach Abstand zum Gelände, Ziehen in Blickrichtung, rechte Maustaste/Umschalt = umsehen (nicht bestellt)', 'speed by distance to the terrain, drag along view, right button/shift = look around (not ordered)')]] },
  { id: 'blickReset', an: 'blickReset',
    versionen: [['v1', 'v1', '06.12.', '5f97fba', false, t('Umsehen-Winkel im Orbit auf 0 (nur mit Ziehen v2)', 'look-around angle reset in orbit (only with drag v2)')]] },
  { id: 'kippen', an: 'kippen',
    versionen: [['v1', 'v1', '27.11.', 'b36e064', false, t('Blick kippt am Boden zum Horizont', 'view tilts to the horizon near the ground')]] },
  { id: 'boden', an: 'boden', regler: ['augeM', 'bodenTiefe', 'radiusKm'], versionen: [['v1', 'v1', '27.11.', 'b36e064', true, t('Zoom bis Augenhöhe (bestellt)', 'zoom to eye height (ordered)')]] },
  { id: 'nahOkt', an: 'nahOkt', versionen: [['v1', 'v1', '27.11.', 'b36e064', false, '']] },
  { id: 'cache', an: 'hoeheCache', versionen: [['v1', 'v1', '05.12.', 'cfa16a7', false, '']],
    verlauf: t('05.12. Standard an, 06.12. Standard aus (nicht bestellt)', '05.12. default on, 06.12. default off') },
  { id: 'meerNah', an: 'meerWellen', regler: ['meerHoehe'], versionen: [['v1', 'v1', '26.11.', 'f42bc1c', false, t('Gerstner-Wellen am Boden (zweite Wellenebene)', 'Gerstner waves near the ground (second wave layer)')]],
    verlauf: t('26.11. entfernt (758bb10), 06.12. zurück, 06.12. Standard aus', 'removed 26.11., back and default off 06.12.') },
  { id: 'spieler', an: 'spieler', versionen: [['v1', 'v1', '27.11.', 'b36e064', false, t('Spielball, Taste B', 'player ball, key B')]],
    verlauf: t('05.12. Pfeiltasten + Auto-Start (cfa16a7), 06.12. Auto-Start entfernt (nicht bestellt)', '05.12. arrows + auto start, 06.12. auto start removed') },
  { id: 'gras', name: t('Gras', 'Grass'), an: 'gras', ver: 'verGras', regler: ['grasSicht', 'grasLicht', 'grasGlanz', 'grasAbstand'], versionen: [
    ['v1', 'v1', '26.11. 14:06', '886574c', false, t('erstes Gras (Quick_Grass-Halme)', 'first grass (Quick_Grass blades)')],
    ['v2', 'v2', '26.11. 21:20', '0be29c1', false, t('Halm-Formel aus GrassGPU', 'blade formula from GrassGPU')],
    ['v3', 'v3', '26.11. 21:27', '9074cbd', false, t('lebendiger, dunkler Boden unter Gras, Licht/Glanz', 'livelier, dark ground under grass, light/sheen')],
    ['v4', 'v4', '26.11. 22:09', 'c707672', false, t('weicht dem Spielball aus', 'yields to the player ball')],
    ['v5', 'v5', '27.11. 12:48', 'fde78c1 / 1897562', false, t('„4–6x schneller“: Rechen-Vorlauf je Büschel, 3 Detailstufen (heute)', '"4-6x faster": precompute per tuft, 3 LODs (today)')]] },
  { id: 'frustum', an: 'frustum', versionen: [['v1', 'v1', '27.11.', 'b36e064', false, '']] },
  { id: 'stillstand', an: 'stillstand',
    versionen: [['v1', 'v1', '24.10.', '4d772b4', false, t('Kein Neuzeichnen, wenn sich das Bild nicht ändert (aus = wie v0.8: jedes Bild zeichnen)', 'no redraw when the image does not change (off = as v0.8)')]] },
  { id: 'stau', an: 'stau',
    versionen: [['v1', 'v1', '27.11.', 'b36e064', false, t('Rückstau-Bremse: kein neues Bild, solange die Grafikkarte 2 Bilder im Rückstand ist (aus = wie v0.8)', 'backlog brake (off = as v0.8)')]] },
];

// Standardwerte der neuen Schalter und Versionswahlen (zustand.js). Live-Stand vom 06.12.2026.
export const BAUSTEINE_V_STANDARD = { verBremse: 'v0612', verZiehen: 'v2611', verGras: 'v5', verAtmo: 'v3', blickReset: true, kippen: true, stillstand: true, stau: true };
// Häkchen der Wert-Module (Erosion, Terrassen …): an, wenn einer ihrer Werte > 0 ist (zustand.js, nach den Mond-Werten).
export function wertSchalter(S) { for (const b of bausteineV()) if (b.wert) S[b.an] = b.wert.some((k) => S[k] > 0); }
// Häkchen, deren Umschalten das Menü neu aufbaut (Regler zeigen/verbergen), und Wert-Module (reaktion.js).
export const anSchluessel = () => new Set(bausteineV().filter((b) => b.an).map((b) => b.an));
export const wertModule = () => Object.fromEntries(bausteineV().filter((b) => b.wert).map((b) => [b.an, b.wert]));
// Regler der Bodennähe: rechts im Menü (Suche findet sie), nicht mehr im Grafik-Abschnitt links
const BODEN_REGLER = ['augeM', 'bodenTiefe', 'radiusKm', 'meerHoehe', 'grasSicht', 'grasLicht', 'grasGlanz', 'grasAbstand'];

const vText = (v) => `${v[1]} · ${v[2]} · ${v[3]} · ${v[4] ? t('abgenommen', 'accepted') : t('ungeprüft', 'unchecked')}`;

// Menü umbauen (S fehlt = alle Regler zeigen, z. B. für itemByKey).
export function versionenEinhaengen(secs, S = null) {
  const alle = secs.flatMap((s) => s.items);
  const finde = (k) => alle.find((i) => i.k === k);
  const bs = bausteineV();
  if (S) wertSchalter(S);
  // 1. Häkchen und Versionswahlen aus ihren Abschnitten nehmen (sie kommen gesammelt nach „Module an/aus“), Regler ausgeschalteter Module ganz weg
  const raus = new Set(bs.flatMap((b) => [b.an, b.ver]).filter(Boolean));
  if (S) for (const b of bs) if (!(b.aktiv ? b.aktiv(S) : !b.an || S[b.an])) for (const k of b.regler ?? []) raus.add(k);
  const boden = [];
  for (const s of secs) {
    s.items = s.items.filter((i) => {
      if (raus.has(i.k)) return false;
      if (s.id === 'grafik' && BODEN_REGLER.includes(i.k)) { boden.push(i); return false; }
      return true;
    });
  }
  // 2. „Module an/aus“: Profil, dann je Modul Häkchen (mit Version, Datum, Commit, Stand) und Versionswahl
  const mod = secs.find((s) => s.id === 'modules');
  const liste = mod.items.filter((i) => !raus.has(i.k));   // Profil und Regler ohne eigenes Modul bleiben vorn
  for (const b of bs) {
    const info = (v) => [v[5], b.verlauf].filter(Boolean).join(' – ');
    if (b.an) {
      const alt = finde(b.an);
      const it = alt ? { ...alt } : { k: b.an, type: 'check', label: b.name ?? (b.versionen[0]?.[5] || b.id) };
      if (!b.ver && b.versionen.length) {
        const v = b.versionen[b.versionen.length - 1];
        it.label = `${it.label} · ${vText(v)}`;
        const h = info(v);
        if (h) it.help = it.help ? `${it.help} (${h})` : h;
      }
      liste.push(it);
    }
    if (b.ver) {
      liste.push({ k: b.ver, type: 'select', label: `${b.name ?? b.id}: ${t('Version', 'version')}`,
        opts: b.versionen.map((v) => [v[0], `${vText(v)} – ${v[5]}`]),
        help: t('Jede Version ist der Code von damals, unverändert. Umschalten zum Vergleichen.', 'Each version is the code of its time, unchanged. Switch to compare.') });
    }
  }
  mod.items = liste;
  // 3. Bodennähe-Regler als eigener Abschnitt rechts
  if (boden.length) secs.splice(secs.indexOf(mod) + 1, 0, { id: 'boden', title: t('Bodennähe & Gras', 'Ground level & grass'), items: boden });
  return secs;
}
