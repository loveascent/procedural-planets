// Menü-Abschnitt „Zufallsplanet“ des Gasriesen.
import type { Panel } from '../../ui';
import type { MenueKontext } from './kontext';
import { newSeed } from '../../presets';
import { t } from '../../i18n';

// Seed-Speicher: Seed und Vorgaben eines Zufallsplaneten merken (Browser, localStorage), wieder laden, Seed als Hex eintippen.
interface SeedEintrag { name: string; seed: number; fam: string; bands: number; storms: string; rings: string }
const SEED_KEY = 'fgp-seeds';
const hex = (n: number) => (n >>> 0).toString(16).padStart(8, '0');
const seedLesen = (text: string): number | null => {
  const m = /^\s*(?:#|0x)?([0-9a-f]{1,8})\s*$/i.exec(text);
  return m ? (parseInt(m[1], 16) >>> 0) || 1 : null;
};
const seedsLaden = (): SeedEintrag[] => { try { return JSON.parse(localStorage.getItem(SEED_KEY) || '[]'); } catch { return []; } };
const seedsSpeichern = (l: SeedEintrag[]) => { try { localStorage.setItem(SEED_KEY, JSON.stringify(l)); } catch { /* Speicher gesperrt */ } };

function seedKasten(app: MenueKontext['app']): HTMLElement {
  const box = document.createElement('div');
  box.className = 'save-box';
  box.innerHTML = `
    <div class="row row-save">
      <input id="seed-in" type="text" maxlength="12" autocomplete="off" spellcheck="false" placeholder="${t('Seed, z. B. bbd9b453', 'Seed, e.g. bbd9b453')}" aria-label="Seed">
      <button id="seed-set" type="button">${t('Setzen', 'Set')}</button>
      <button id="seed-copy" type="button" aria-label="${t('Seed kopieren', 'Copy seed')}">⧉</button>
    </div>
    <div class="row row-save">
      <input id="seed-name" type="text" maxlength="40" placeholder="${t('Name (leer = Seed)', 'Name (empty = seed)')}">
      <button id="seed-save" type="button">${t('Seed merken', 'Save seed')}</button>
    </div>
    <div class="row row-save">
      <select id="seed-list" aria-label="${t('Gemerkte Seeds', 'Saved seeds')}"></select>
      <button id="seed-load" type="button">${t('Laden', 'Load')}</button>
      <button id="seed-del" type="button" aria-label="${t('Gemerkten Seed löschen', 'Delete saved seed')}">✕</button>
    </div>
    <p class="note" id="seed-msg" aria-live="polite"></p>`;
  const $ = <T extends HTMLElement>(id: string) => box.querySelector('#' + id) as T;
  const msg = (x: string) => { $('seed-msg').textContent = x; };
  const inp = $<HTMLInputElement>('seed-in');
  const zeige = () => { if (document.activeElement !== inp) inp.value = app.S.preset === 'Zufall' ? hex(app.S.seed) : ''; };
  const fuellen = () => {
    const sel = $<HTMLSelectElement>('seed-list');
    const l = seedsLaden();
    sel.innerHTML = l.length ? '' : `<option value="">${t('noch kein Seed gemerkt', 'no seed saved yet')}</option>`;
    l.forEach((e, i) => { const o = document.createElement('option'); o.value = String(i); o.textContent = `${e.name} · #${hex(e.seed)}`; sel.append(o); });
  };
  const anwenden = (seed: number, vor?: Partial<Pick<SeedEintrag, 'fam' | 'bands' | 'storms' | 'rings'>>) => {
    app.S.preset = 'Zufall';
    app.S.seed = seed;
    if (vor) {
      if (vor.fam !== undefined) app.S.rndFamily = vor.fam;
      if (vor.bands !== undefined) app.S.rndBands = vor.bands;
      if (vor.storms !== undefined) app.S.rndStorms = vor.storms as typeof app.S.rndStorms;
      if (vor.rings !== undefined) app.S.rndRings = vor.rings as typeof app.S.rndRings;
    }
    app.applyPreset(); app.panel.refresh(); app.remember(); zeige();
  };
  $('seed-set').addEventListener('click', () => {
    const n = seedLesen(inp.value);
    if (n === null) { msg(t('Kein gültiger Seed: bis zu 8 Zeichen 0–9, a–f (so wie oben neben „Zufall #“).', 'Not a valid seed: up to 8 characters 0–9, a–f (as shown next to “Zufall #”).')); return; }
    anwenden(n);
    msg(t(`Seed #${hex(n)} gesetzt (mit den Vorgaben, die unten gewählt sind).`, `Seed #${hex(n)} set (with the options chosen below).`));
  });
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('seed-set').click(); });
  $('seed-copy').addEventListener('click', () => {
    const x = hex(app.S.seed);
    navigator.clipboard.writeText(x).then(() => msg(t(`Seed #${x} kopiert.`, `Seed #${x} copied.`))).catch(() => { inp.value = x; inp.select(); msg(t('Seed steht im Feld, markiert zum Kopieren.', 'The seed is in the field, selected for copying.')); });
  });
  $('seed-save').addEventListener('click', () => {
    const nm = $<HTMLInputElement>('seed-name');
    const e: SeedEintrag = { name: nm.value.trim() || `#${hex(app.S.seed)}`, seed: app.S.seed >>> 0, fam: app.S.rndFamily, bands: app.S.rndBands, storms: app.S.rndStorms, rings: app.S.rndRings };
    const l = seedsLaden().filter((x) => !(x.seed === e.seed && x.fam === e.fam && x.bands === e.bands && x.storms === e.storms && x.rings === e.rings));
    l.unshift(e);
    seedsSpeichern(l.slice(0, 200));
    fuellen(); nm.value = '';
    msg(t(`Seed #${hex(e.seed)} gemerkt (nur in diesem Browser), samt Vorgaben.`, `Seed #${hex(e.seed)} saved (in this browser only), with its options.`));
  });
  $('seed-load').addEventListener('click', () => {
    const e = seedsLaden()[Number($<HTMLSelectElement>('seed-list').value)];
    if (!e) return;
    anwenden(e.seed, e);
    msg(t(`Geladen: ${e.name}`, `Loaded: ${e.name}`));
  });
  $('seed-del').addEventListener('click', () => {
    const i = Number($<HTMLSelectElement>('seed-list').value);
    const l = seedsLaden();
    if (!l[i]) return;
    const [weg] = l.splice(i, 1);
    seedsSpeichern(l); fuellen();
    msg(t(`Gelöscht: ${weg.name}`, `Deleted: ${weg.name}`));
  });
  fuellen(); zeige();
  // Feld nachführen, wenn der Seed anderswo wechselt („Neuer Zufallsplanet“, Vorlagenwahl, Laden); endet, wenn das Menü neu gebaut wird.
  const uhr = window.setInterval(() => { if (!box.isConnected) clearInterval(uhr); else zeige(); }, 500);
  return box;
}

export function abschnittZufall(p: Panel, k: MenueKontext): Panel {
  const { app, fx } = k;
  return p
    .section(t('Zufallsplanet', 'Random planet'), t('Würfelt einen neuen Planeten. Mit den Vorgaben lenkst du den Zufall; „egal“ lässt ihn frei. Gleicher Seed und gleiche Vorgaben ergeben immer denselben Planeten.',
      'Rolls a new planet. The options steer the dice; “any” leaves them free. Same seed and same options always give the same planet.'), app.S.preset === 'Zufall')
    .select('rndFamily', t('Familie', 'Family'), [['', t('egal', 'any')], ['jovian', t('jupiterartig', 'Jupiter-like')], ['saturnian', t('saturnartig', 'Saturn-like')], ['ice', t('Eisriese', 'ice giant')], ['hot', t('heißer Jupiter', 'hot Jupiter')], ['exotic', t('exotisch', 'exotic')]],
      t('Bestimmt Farbraum, Bandzahl, Stärke des Äquatorjets und Stimmung.', 'Sets colour range, band count, equatorial jet strength and mood.'))
    .range('rndBands', t('Bänder', 'Bands'), 0, 30, 1,
      t('Anzahl der Farbbänder und Jets. 0 = würfeln. Physikalisch hängt sie von Rotation, Größe und Windstärke ab (Rhines-Skala).',
        'Number of colour bands and jets. 0 = roll. Physically it depends on rotation, size and wind speed (Rhines scale).') + fx('L<sub>β</sub> = π·√(2U/β),  β = 2Ω·cos φ / R'), (v) => (v === 0 ? t('Zufall', 'roll') : String(v)))
    .select('rndStorms', t('Stürme', 'Storms'), [['auto', t('egal', 'any')], ['none', t('keine', 'none')], ['few', t('wenige', 'few')], ['many', t('viele', 'many')]],
      t('Wie viele Stürme die Vorlage mitbringt. Neue entstehen zusätzlich über „Neue Stürme“.', 'How many storms the preset brings. More can form via “New storms”.'))
    .select('rndRings', t('Ringe', 'Rings'), [['auto', t('egal', 'any')], ['yes', t('ja', 'yes')], ['no', t('nein', 'no')]], t('Ringe erzwingen oder verbieten.', 'Force or forbid rings.'))
    .buttons([
      ['btn-seed', t('🎲 Neuer Zufallsplanet', '🎲 New random planet'), () => { app.S.preset = 'Zufall'; app.S.seed = newSeed(); app.applyPreset(); app.panel.refresh(); app.remember(); }],
    ])
    .custom(seedKasten(app));
}
