import { t } from '../../i18n';

// Bausteine: JEDES Modul steht hier mit Häkchen (an/aus), Versionsnummer (durchschaltbar, wenn es mehrere Codestände gibt) und seinen Reglern.
// Menüregel: jedes Modul ist eine Gruppe in seinem Abschnitt (Häkchen, Versionswahl, Regler); Versionswahl und Regler erscheinen nur, wenn es an ist.
//   reglerVer  Regler, die nur zu einer Version gehören ({ v2: [...] })
//   werte      Reglerwerte, die beim Umschalten auf eine Version gesetzt werden (Standardwerte von damals)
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
  // Wellen v2 = v1 + Gerstner-Wellen am Boden (Schalter S.meerWellen, seit 26.11.); der Spielball schwimmt darauf. Versionswahl setzt S.meerWellen (reaktion.js).
  { id: 'wellen', sec: 'sea', name: t('Wellen', 'Waves'), an: 'modWaves', ver: 'verWellen', regler: ['waves'], reglerVer: { v2: ['meerHoehe'] }, ersetzt: ['meerWellen'], versionen: [
    V08(t('Wellen und Glitzer auf dem Meer', 'Waves and glint on the sea')),
    ['v2', 'v2', '26.11.', 'f42bc1c', false, t('dazu am Boden Gerstner-Wellen (bis ~300 m), Schaum, Glanz; der Spielball schwimmt und reitet darauf', 'plus Gerstner waves near the ground (within ~300 m), foam, glint; the player ball floats and rides on them')]],
    verlauf: t('24.10. (4d772b4) ohne Auftrag ausgeschaltet („flackerten“); 06.12. wieder an. v2: 26.11. entfernt (758bb10), 06.12. zurück', '24.10. (4d772b4) switched off unasked; 06.12. on again. v2: removed 26.11., back 06.12.') },
  { id: 'brandung', sec: 'sea', an: 'modBrandung', wert: ['foam'], regler: ['foam'], name: t('Brandung', 'Surf'), versionen: [V08()],
    verlauf: t('26.11. (f42bc1c) Schaum mit Meer nah gekoppelt, wirkt nur mit „Meer nah“', '26.11. coupled to near sea') },
  { id: 'wolken', sec: 'clouds', an: 'modClouds', regler: ['cover', 'cloudOpO', 'cloudOp', 'cloudH', 'wind', 'cloudShadow'], versionen: [V08()] },
  { id: 'atmo', sec: 'atmo', name: t('Atmosphäre', 'Atmosphere'), an: 'modAtmo', ver: 'verAtmo', regler: ['atmo', 'thick', 'haze'], versionen: [
    V08(t('Original', 'original')),
    ['v2', 'v2', '26.11.', '886574c', false, t('Luft endet am Gelände (Bodennähe)', 'air ends at the terrain (ground level)')],
    ['v3', 'v3', '27.11.', 'fde78c1', false, t('Strahlschritte nach Streckenlänge (schneller am Boden, heute)', 'ray steps by path length (today)')]] },
  { id: 'saum', sec: 'atmo', an: 'modRim', regler: ['rimStr'], versionen: [V08()] },
  { id: 'schatten', sec: 'terrain', an: 'modShadows', regler: ['shadows'], versionen: [V08()] },
  { id: 'bloom', sec: 'env', an: 'modBloom', regler: ['bloom'], versionen: [V08()] },
  { id: 'flare', sec: 'env', an: 'modFlare', regler: ['flare'], versionen: [V08()] },
  { id: 'himmel', sec: 'env', an: 'modHimmel', wert: ['nebula', 'stars'], regler: ['nebula', 'mwWidth', 'mwCore', 'mwDust', 'mwHii', 'stars'], name: t('Milchstraße & Sterne', 'Milky Way & stars'), versionen: [V08()] },
  { id: 'wasser', sec: 'sea', an: 'modWaterBody', regler: ['clarity'], versionen: [V08()] },   // Klarheit = Sichttiefe der Wasserfarbe
  { id: 'glanz', sec: 'material', an: 'modGlanz', wert: ['gloss'], regler: ['gloss'], name: t('Glanz (Land)', 'Gloss (land)'), versionen: [V08()] },
  { id: 'himmelslicht', sec: 'light', an: 'modHimmelslicht', wert: ['ambientP'], regler: ['ambientP'], name: t('Himmelslicht', 'Skylight'), versionen: [V08()] },
  { id: 'eis', sec: 'sea', an: 'modIce', versionen: [V08()] },
  { id: 'kavitaet', sec: 'terrain', an: 'modCavity', versionen: [V08()] },
  { id: 'gebirge', sec: 'terrain', an: 'modMountains', versionen: [V08()] },
  { id: 'sonne', sec: 'env', an: 'modSun', versionen: [V08()] },
  { id: 'vulkane', sec: 'terrain', an: 'volcanoOn', regler: ['volcanoes', 'volcanoType'], versionen: [V08()] },
  { id: 'fluesse', sec: 'terrain', an: 'modFluesse', wert: ['rivers'], ver: 'rivers', regler: ['riverAmount', 'craterFill'], name: t('Flüsse & Seen', 'Rivers & lakes'), versionen: [] },   // Versionen: Auswahl „Flüsse & Seen“ (v23, v24, neu)
  { id: 'netz', sec: 'terrain', ver: 'mesh', versionen: [] },   // Versionen: Auswahl „Gelände-Netz“ (v23, v24)
  { id: 'erosion', sec: 'terrain', an: 'modErosion', wert: ['erosion'], regler: ['erosion'], name: t('Erosion', 'Erosion'), versionen: [V08()] },
  { id: 'terrassen', sec: 'terrain', an: 'modTerrassen', wert: ['terrace'], regler: ['terrace'], name: t('Terrassen', 'Terraces'), versionen: [V08()] },
  { id: 'feindetail', sec: 'terrain', an: 'modFeindetail', wert: ['detail'], regler: ['detail'], name: t('Feindetail', 'Fine detail'), versionen: [V08()] },
  { id: 'relief', sec: 'terrain', an: 'modRelief', wert: ['relief'], regler: ['relief', 'bump'], name: t('Relief', 'Relief'), versionen: [V08()] },
  { id: 'drehen', sec: 'motion', an: 'rotate', regler: ['spin', 'spinZoom'], versionen: [V08()] },
  { id: 'bremse', sec: 'motion', name: t('Drehung bremsen beim Zoomen', 'Slow spin when zoomed'), ver: 'verBremse', versionen: [
    V08(t('Drehung bremst nach Abstand zur Kugel', 'spin slows by distance to the sphere')),
    ['v0612', 'v2', '06.12.', 'd9e404c', false, t('bremst nach Abstand zum Gelände, Stillstand am Boden (bestellt)', 'slows by distance to the terrain, stop at the ground (ordered)')]].map((v) => (v[0] === 'v1' ? ['v08', ...v.slice(1)] : v)) },
  { id: 'ziehen', sec: 'motion', name: t('Ziehen mit der Maus', 'Mouse drag'), ver: 'verZiehen', versionen: [
    ['v08', 'v1', '06.10.', 'e7b385d (v0.8.0)', true, t('Ziehen dreht den Planeten, Tempo nach Abstand zur Kugel', 'drag turns the planet, speed by distance to the sphere')],
    ['v2611', 'v2', '26.11.', '886574c', false, t('Tempo nach Abstand zum Gelände, Ziehen in Blickrichtung, rechte Maustaste/Umschalt = umsehen (nicht bestellt)', 'speed by distance to the terrain, drag along view, right button/shift = look around (not ordered)')]] },
  { id: 'blickReset', sec: 'motion', an: 'blickReset',
    versionen: [['v1', 'v1', '06.12.', '5f97fba', false, t('Umsehen-Winkel im Orbit auf 0 (nur mit Ziehen v2)', 'look-around angle reset in orbit (only with drag v2)')]] },
  { id: 'kippen', sec: 'motion', an: 'kippen',
    versionen: [['v1', 'v1', '27.11.', 'b36e064', false, t('Blick kippt am Boden zum Horizont', 'view tilts to the horizon near the ground')]] },
  { id: 'boden', sec: 'boden', an: 'boden', regler: ['augeM', 'bodenTiefe'], versionen: [['v1', 'v1', '27.11.', 'b36e064', true, t('Zoom bis Augenhöhe (bestellt)', 'zoom to eye height (ordered)')]] },
  // Maßstab am Boden: Augenhöhe, Gras, Ball, nahe Wellen sind in Metern; der Radius rechnet Meter in Planeteneinheiten um (nur Bodennähe, nicht das Orbitbild).
  // v2: Berge und ferne Wellen sind gegenüber dem Erdradius ~10× überhöht (gemessen 06.12.: höchster Punkt Seed 92796202 85,7 km ↔ Everest 8,85 km = 9,7×;
  // feinste ferne Welle R/6765 = 940 m ↔ Windwellen ~100 m). Radius /10 macht Mensch, Gras und Ball so groß, wie Berge und Wellen es dem Auge sagen.
  { id: 'massstab', sec: 'boden', name: t('Maßstab am Boden', 'Ground scale'), ver: 'verMassstab', regler: ['radiusKm'],
    werte: { v1: { radiusKm: 6371 }, v2: { radiusKm: 637 }, v3: { radiusKm: 64 } }, versionen: [
    ['v1', 'v1', '27.11.', 'b36e064', false, t('Erdradius 6371 km: Mensch und Gras gegenüber Bergen und Wellen 10× zu klein', 'Earth radius 6371 km: people and grass 10× too small next to mountains and waves')],
    ['v2', 'v2', '06.12.', 'neu', false, t('Radius 637 km: Mensch, Gras, Ball passen zu Bergen und Wellen (Augenmaß)', 'radius 637 km: people, grass, ball match mountains and waves')],
    ['v3', 'v3', '06.12.', 'neu', false, t('Radius 64 km (Faktor 100): Strand mit fernen Wellen sieht aus wie auf Augenhöhe, wenn die Kamera auf Augenhöhe ist (Auftraggeber gegen Google Maps)', 'radius 64 km (factor 100): beach looks like eye level when the camera is at eye level')]] },
  { id: 'nahOkt', sec: 'boden', an: 'nahOkt', versionen: [['v1', 'v1', '27.11.', 'b36e064', false, '']] },
  { id: 'cache', sec: 'boden', an: 'hoeheCache', versionen: [['v1', 'v1', '05.12.', 'cfa16a7', false, '']],
    verlauf: t('05.12. Standard an, 06.12. Standard aus (nicht bestellt)', '05.12. default on, 06.12. default off') },
  { id: 'spieler', sec: 'boden', an: 'spieler', name: t('Spielball & Gehen (WASD, Leertaste, Taste B)', 'Player ball & walking (WASD, space, key B)'),
    ver: 'verSpieler', versionen: [['v1', 'v1', '26.11. 22:09', 'c707672', false, t('Ball auf dem Gelände, WASD gehen, Sprung, Schwimmen, 3. Person; nur mit Häkchen oder Taste B', 'ball on the terrain, WASD walk, jump, swim, third person; only via checkbox or key B')],
      ['v2', 'v2', '05.12.', 'cfa16a7', false, t('Ball startet von selbst unter 300 m über dem Gelände (am 06.12. ohne Auftrag entfernt, zurück)', 'ball starts by itself below 300 m (removed 06.12. unasked, restored)')]],
    verlauf: t('26.11. (f42bc1c) schwimmt auf Wellen v2; 05.12. Pfeiltasten + Auto-Start (cfa16a7), 06.12. Auto-Start entfernt (nicht bestellt)', '26.11. floats on waves v2; 05.12. arrows + auto start, 06.12. auto start removed') },
  // werte: Standardwerte der Regler zur jeweiligen Version (aus zustand.js des Commits), beim Umschalten gesetzt (reaktion.js); sonst = alle übrigen Versionen
  { id: 'gras', sec: 'boden', name: t('Gras', 'Grass'), an: 'gras', ver: 'verGras', regler: ['grasAb', 'grasSicht', 'grasLicht', 'grasGlanz', 'grasAbstand'],
    werte: { v1: { grasSicht: 18, grasAbstand: 0.12, grasMax: 320 }, sonst: { grasSicht: 50, grasAbstand: 0.13, grasMax: 768 } }, versionen: [
    ['v1', 'v1', '26.11. 14:06', '886574c', false, t('erstes Gras (Quick_Grass-Halme)', 'first grass (Quick_Grass blades)')],
    ['v2', 'v2', '26.11. 21:20', '0be29c1', false, t('Halm-Formel aus GrassGPU', 'blade formula from GrassGPU')],
    ['v3', 'v3', '26.11. 21:27', '9074cbd', false, t('lebendiger, dunkler Boden unter Gras, Licht/Glanz', 'livelier, dark ground under grass, light/sheen')],
    ['v4', 'v4', '26.11. 22:09', 'c707672', false, t('weicht dem Spielball aus', 'yields to the player ball')],
    ['v5', 'v5', '27.11. 12:48', 'fde78c1 / 1897562', false, t('„4–6x schneller“: Rechen-Vorlauf je Büschel, 3 Detailstufen (heute)', '"4-6x faster": precompute per tuft, 3 LODs (today)')]] },
  // Gemeinsamer Code als Baustein (Auftrag 06.12.: Menü, Suche … bekommen Versionen). Standard v2 = Vorschau-Stand, v1 = live bis 06.12.
  { id: 'menue', sec: 'modules', name: t('Menü-Anordnung', 'Menu layout'), ver: 'verMenue', versionen: [
    ['v1', 'v1', '06.12.', 'acc28ce (live)', false, t('Versionstext und Versionswahl im Abschnitt des Moduls, alle Regler immer sichtbar', 'version text and choice in the module section, all controls always visible')],
    ['v2', 'v2', '06.12.', 'a912359', false, t('je Modul eine Gruppe: Häkchen, Version, Regler nur wenn an; Abschnitt „Bodennähe & Gras“ offen', 'one group per module: checkbox, version, controls only when on')]] },
  { id: 'suche', sec: 'modules', name: t('Regler-Suche', 'Control search'), ver: 'verSuche', versionen: [
    ['v1', 'v1', '29.09.', 'cc5c959', true, t('findet nur Namen, die mit dem Getippten beginnen', 'finds only names starting with the typed text')],
    ['v2', 'v2', '06.12.', 'f84242c', false, t('findet das Getippte irgendwo im Namen („ball“ → Spielball)', 'finds the text anywhere in the name')]] },
  { id: 'frustum', sec: 'grafik', an: 'frustum', versionen: [['v1', 'v1', '27.11.', 'b36e064', false, '']] },
  { id: 'stillstand', sec: 'grafik', an: 'stillstand',
    versionen: [['v1', 'v1', '24.10.', '4d772b4', false, t('Kein Neuzeichnen, wenn sich das Bild nicht ändert (aus = wie v0.8: jedes Bild zeichnen)', 'no redraw when the image does not change (off = as v0.8)')]] },
  { id: 'stau', sec: 'grafik', an: 'stau',
    versionen: [['v1', 'v1', '27.11.', 'b36e064', false, t('Rückstau-Bremse: kein neues Bild, solange die Grafikkarte 2 Bilder im Rückstand ist (aus = wie v0.8)', 'backlog brake (off = as v0.8)')]] },
];

// Standardwerte der neuen Schalter und Versionswahlen (zustand.js). Live-Stand vom 06.12.2026.
export const BAUSTEINE_V_STANDARD = { verBremse: 'v0612', verZiehen: 'v2611', verGras: 'v5', verAtmo: 'v3', verWellen: 'v1', verMassstab: 'v3', verSpieler: 'v2', verMenue: 'v2', verSuche: 'v2', blickReset: true, kippen: true, stillstand: true, stau: true };
// Häkchen der Wert-Module (Erosion, Terrassen …): an, wenn einer ihrer Werte > 0 ist (zustand.js, nach den Mond-Werten).
// Wellen-Version folgt dem alten Schalter S.meerWellen (Adresse/Prüfskripte setzen ihn direkt).
export function wertSchalter(S) {
  for (const b of bausteineV()) if (b.wert) S[b.an] = b.wert.some((k) => S[k] > 0);
  S.verWellen = S.meerWellen ? 'v2' : 'v1';
}
// Häkchen, deren Umschalten das Menü neu aufbaut (Regler zeigen/verbergen), und Wert-Module (reaktion.js).
export const anSchluessel = () => new Set(bausteineV().filter((b) => b.an).map((b) => b.an));
export const wertModule = () => Object.fromEntries(bausteineV().filter((b) => b.wert).map((b) => [b.an, b.wert]));

const vText = (v) => `${v[1]} · ${v[2]}${v[4] ? '' : ` · ${t('ungeprüft', 'unchecked')}`}`;   // kurz im Namen; Commit steht in der Erklärung (i)
const vLang = (v) => `${v[1]} · ${v[2]} · ${v[3]} · ${v[4] ? t('abgenommen', 'accepted') : t('ungeprüft', 'unchecked')}`;
// Sortierschlüssel der Menüzeilen: Modulname + Platz in der Gruppe (ui.ts sortKey)
export const GRUPPEN_SORT = new Map();

// Menü umbauen: jedes Modul ist eine Gruppe in seinem Abschnitt – Häkchen (Name, Version, Datum, Commit, Stand), Versionswahl, darunter seine Regler,
// die nur erscheinen, wenn das Modul an ist. S fehlt = alle Regler zeigen (itemByKey).
// Menü v1 (live bis 06.12., origin/main): wortgleich übernommen. Abweichungen: vText dort = vLang hier; Module ohne Versionsliste (Flüsse, Gelände-Netz, seit 06.12.) übersprungen statt Absturz.
function menueV1(secs) {
  for (const b of bausteineV()) {
    const sec = secs.find((s) => s.id === b.sec);
    if (!sec) continue;
    const info = (v) => [v[5], b.verlauf].filter(Boolean).join(' – ');
    if (b.an) {
      let it = sec.items.find((i) => i.k === b.an) ?? secs.flatMap((s) => s.items).find((i) => i.k === b.an);
      if (!it) { it = { k: b.an, type: 'check', label: b.versionen[0]?.[5] || b.id }; sec.items.push(it); }
      if (!b.ver && b.versionen.length) {
        const v = b.versionen[b.versionen.length - 1];
        it.label = `${it.label} · ${vLang(v)}`;
        const h = info(v);
        if (h) it.help = it.help ? `${it.help} (${h})` : h;
      }
    }
    if (b.ver && b.versionen.length) {
      sec.items.push({ k: b.ver, type: 'select', label: `${b.name ?? b.id}: ${t('Version', 'version')}`,
        opts: b.versionen.map((v) => [v[0], `${vLang(v)} – ${v[5]}`]),
        help: t('Jede Version ist der Code von damals, unverändert. Umschalten zum Vergleichen.', 'Each version is the code of its time, unchanged. Switch to compare.') });
    }
  }
  return secs;
}

export function versionenEinhaengen(secs, S = null) {
  if (S && S.verMenue === 'v1') { GRUPPEN_SORT.clear(); return menueV1(secs); }
  const alle = secs.flatMap((s) => s.items);
  const finde = (k) => alle.find((i) => i.k === k);
  const bs = bausteineV();
  if (S) wertSchalter(S);
  if (S) GRUPPEN_SORT.clear();
  const besitzer = new Map();
  for (const b of bs) for (const k of [b.an, b.ver, ...(b.regler ?? []), ...Object.values(b.reglerVer ?? {}).flat(), ...(b.ersetzt ?? [])]) if (k) besitzer.set(k, b);
  const an = (b) => !S || !b.an || !!S[b.an];
  const gruppe = (b) => {
    const g = [];
    const info = (v) => [vLang(v), v[5], b.verlauf].filter(Boolean).join(' – ');
    if (b.an) {
      const alt = finde(b.an);
      const it = alt ? { ...alt } : { k: b.an, type: 'check', label: b.name ?? (b.versionen[0]?.[5] || b.id) };
      if (b.name) it.label = b.name;
      if (!b.ver && b.versionen.length) {
        const v = b.versionen[b.versionen.length - 1];
        it.label = `${it.label} · ${vText(v)}`;
        const h = info(v);
        if (h) it.help = it.help ? `${it.help} (${h})` : h;
      }
      g.push(it);
    }
    if (an(b)) {
      if (b.ver && b.versionen.length) g.push({ k: b.ver, type: 'select', label: `${b.name ?? b.id}: ${t('Version', 'version')}`,
        opts: b.versionen.map((v) => [v[0], `${vLang(v)} – ${v[5]}`]),
        help: t('Jede Version ist der Code von damals, unverändert. Umschalten zum Vergleichen.', 'Each version is the code of its time, unchanged. Switch to compare.') });
      else if (b.ver && finde(b.ver)) g.push(finde(b.ver));   // vorhandene Auswahl mit Versionen (Flüsse, Gelände-Netz)
      for (const k of [...(b.regler ?? []), ...(b.reglerVer?.[S ? S[b.ver] : ''] ?? (S ? [] : Object.values(b.reglerVer ?? {}).flat()))]) { const r = finde(k); if (r) g.push(r); }
    }
    const name = (b.an ? (b.name ?? (finde(b.an)?.label ?? b.id)) : (b.name ?? finde(b.ver)?.label ?? b.id));
    g.forEach((it, i) => GRUPPEN_SORT.set(it.k, `${name}${String(i).padStart(2, '0')}`));
    return g;
  };
  const modIdx = secs.findIndex((s) => s.id === 'modules');
  if (!secs.some((s) => s.id === 'boden')) secs.splice(modIdx + 1, 0, { id: 'boden', title: t('Bodennähe & Gras', 'Ground level & grass'), open: true, items: [] });   // offen: Ball, Gras sonst unsichtbar
  for (const s of secs) {
    const neu = [], fertig = new Set();
    for (const it of s.items) {
      const b = besitzer.get(it.k);
      if (!b) { neu.push(it); continue; }
      if (b.sec === s.id && !fertig.has(b)) { neu.push(...gruppe(b)); fertig.add(b); }
    }
    for (const b of bs) if (b.sec === s.id && !fertig.has(b)) { neu.push(...gruppe(b)); fertig.add(b); }
    s.items = neu;
  }
  return secs.filter((s) => s.items.length);
}
