// Höhen-Zwischenspeicher für die Gelände-Kacheln (Bodennähe). Vorher rechnete vsPatch in JEDEM Bild für jeden Eckpunkt jeder Kachel
// Karte + Feindetail + 12 Nah-Oktaven neu (≈ 1200 Kacheln × 1225 Punkte am Boden). Die Höhe eines Gitterpunkts hängt aber nur von der Kachel,
// den Einstellungen und – über die Ausblendung der feinen Oktaven nach dem Abstand – ganz schwach von der Kamera ab. Darum:
//   • jede sichtbare Kachel bekommt einen Platz im Puffer (Schlüssel = Seite, u0, v0, Größe); die Höhen rechnet csKachel (scene_vertex.js) einmal,
//   • neu gerechnet wird nur, wenn die Kachel neu ist, sich etwas an den Einstellungen/Karten geändert hat (Stempel `gen`), oder die Kamera sich
//     gegenüber dem Rechenzeitpunkt um mehr als `T` mal den Abstand zur Kachel bewegt hat (dann hat sich die Ausblendung messbar geändert;
//     bei 3 % Abstandsänderung ist die Änderung einer Oktave kleiner als ein Bildpunkt – ihre Wellenlänge ist ja gerade ≈ Bildpunktgröße),
//   • im Stand (oder bei langsamer Bewegung) rechnet das Gelände damit gar nichts; beim Gehen nur die nahen Kacheln.
// Der Eckpunkt-Shader liest `hLies[(pc.w − 1)·PW² + vertex_index]`; pc.w = 0 heißt: nicht gespeichert, wie früher rechnen.
import { PATCH_G } from '../shader/patch.js';

export const PW = PATCH_G + 3;           // Gitterbreite mit Schürze (netz.js patchGrid)
const PW2 = PW * PW;
const PLAETZE = 3072;                    // Kacheln im Speicher: ~15 MB; am Boden sind ~1200 sichtbar
const T_BEWEGUNG = 0.03;                 // erneut rechnen, wenn die Kamera um mehr als 3 % des Abstands zur Kachel gewandert ist
const MAX_ALT = 400;                     // höchstens so viele schon vorhandene (veraltete) Kacheln je Bild erneuern; neue immer alle
// ext: { S, device*, L*, INST_F }
export function createKachelCache(ext) {
  let geraet = null, hBuf = null, liste = null, gruppeR = null, gruppeW = null, instBuf = null;
  const karte = new Map();               // Schlüssel → { platz (1…), cam: [x,y,z], gen, bild }
  let frei = [], bild = 0, gen = 1, signatur = '', pipeline = null, warAktiv = false, warUnruhig = false;
  let aktiv = false, n = 0;
  const kandidaten = [];                 // veraltete Kacheln: [Verhältnis, Eintrag, Instanznummer]
  const stat = { neu: 0, alt: 0, bestand: 0, nichtGespeichert: 0 };
  const listeCPU = new Uint32Array(16384);

  function aufbauen(instanzen) {
    geraet = ext.device;
    karte.clear();
    frei = Array.from({ length: PLAETZE }, (_, i) => PLAETZE - i);   // 1-basiert; pop() gibt zuerst 1
    hBuf = geraet.createBuffer({ size: PLAETZE * PW2 * 4, usage: GPUBufferUsage.STORAGE });
    liste = geraet.createBuffer({ size: 16384 * 4, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
    instBuf = instanzen;
    gruppeR = geraet.createBindGroup({ layout: ext.L.kachelR, entries: [{ binding: 5, resource: { buffer: hBuf } }] });
    gruppeW = geraet.createBindGroup({ layout: ext.L.kachelW, entries: [[6, hBuf], [7, liste], [8, instBuf]].map(([binding, buffer]) => ({ binding, resource: { buffer } })) });
    gen++;
  }

  // Je Bild vor buildPatches. an: Zwischenspeicher gewünscht und möglich; stand: alles, wovon die Höhen abhängen (wie beim Gras-Ring);
  // rechner: die Pipeline csKachel (neu übersetzt → alles neu); unruhig: Karten werden gerade erzeugt.
  function vorbereiten(instanzen, an, stand, rechnerPipeline, unruhig) {
    bild++;
    n = 0; stat.neu = stat.alt = stat.bestand = stat.nichtGespeichert = 0; kandidaten.length = 0;
    aktiv = !!(an && rechnerPipeline);
    if (!aktiv) { warAktiv = false; return; }
    if (geraet !== ext.device || instBuf !== instanzen) aufbauen(instanzen);
    if (stand !== signatur || rechnerPipeline !== pipeline || unruhig || warUnruhig || !warAktiv) gen++;
    signatur = stand; pipeline = rechnerPipeline; warUnruhig = unruhig; warAktiv = true;
    if (karte.size > PLAETZE * 0.85) {   // Platz knapp: alles, was in den letzten 2 s nicht gebraucht wurde, freigeben
      for (const [k, e] of karte) if (e.bild < bild - 120) { frei.push(e.platz); karte.delete(k); }
    }
  }

  // Beim Aufbau der Kachelliste je Blattkachel aufgerufen. Gibt den 1-basierten Platz zurück (0 = nicht gespeichert).
  // c: Kachelmitte auf der Einheitskugel, arc: halbe Diagonale (Bogenmaß), eo: Kamera im Planetenraum (double), idx: Instanznummer.
  function zuweisen(f, u0, v0, sz, c, arc, eo, idx) {
    if (!aktiv) return 0;
    // Schlüssel als Zahl (schneller als ein Text): Seite, Stufe, Kachelspalte, Kachelzeile; sz ist eine Zweierpotenz, u0 und v0 sind ganze Vielfache von sz
    const key = ((f * 32 + Math.round(-Math.log2(sz))) * 4194304 + Math.round(u0 / sz)) * 4194304 + Math.round(v0 / sz);
    let e = karte.get(key);
    if (!e) {
      let platz = frei.pop();
      if (!platz) { for (const [k, x] of karte) if (x.bild < bild) { frei.push(x.platz); karte.delete(k); } platz = frei.pop(); }
      if (!platz) { stat.nichtGespeichert++; return 0; }
      e = { platz, cam: null, gen: 0, bild };
      karte.set(key, e);
    }
    e.bild = bild;
    if (e.gen !== gen || !e.cam) { markieren(e, eo, idx); stat.neu++; return e.platz; }
    const cam = e.cam, dx = eo[0] - cam[0], dy = eo[1] - cam[1], dz = eo[2] - cam[2];
    const weg2 = dx * dx + dy * dy + dz * dz;
    if (weg2 > 0) {
      const ex = c[0] - eo[0], ey = c[1] - eo[1], ez = c[2] - eo[2];
      const nah = Math.max(Math.sqrt(ex * ex + ey * ey + ez * ez) - arc, 1e-9);
      const grenze = T_BEWEGUNG * nah;
      if (weg2 > grenze * grenze) { kandidaten.push([Math.sqrt(weg2) / grenze, e, idx]); return e.platz; }
    }
    stat.bestand++;
    return e.platz;
  }
  function markieren(e, eo, idx) { e.cam = [eo[0], eo[1], eo[2]]; e.gen = gen; listeCPU[n++] = idx; }

  // Nach buildPatches (Instanzdaten sind im Puffer): veraltete, aber vorhandene Kacheln – die mit der größten Überschreitung zuerst, begrenzt –
  // zum Neurechnen vormerken, dann Liste hochladen.
  function abschliessen(eo) {
    if (!aktiv) return;
    kandidaten.sort((a, b) => b[0] - a[0]);
    const m = Math.min(kandidaten.length, MAX_ALT);
    for (let i = 0; i < m; i++) markieren(kandidaten[i][1], eo, kandidaten[i][2]);
    stat.alt = m; stat.bestand += kandidaten.length - m;
    if (n) ext.device.queue.writeBuffer(liste, 0, listeCPU, 0, n);
  }

  function rechnen(enc, pipe, g0, gD) {
    if (!aktiv || !n) return;
    const cp = enc.beginComputePass();
    cp.setPipeline(pipe);
    cp.setBindGroup(0, g0);
    cp.setBindGroup(1, gD);
    cp.setBindGroup(2, gruppeW);
    cp.dispatchWorkgroups(Math.ceil(PW2 / 64), n);
    cp.end();
  }
  // Der Eckpunkt-Shader braucht in jedem Fall eine Bindung (Pipeline-Layout); ohne Zwischenspeicher eine winzige Attrappe, aus der nie gelesen wird (pc.w = 0).
  let attrappe = null, attrappeGeraet = null;
  function lesegruppe() {
    if (aktiv && gruppeR) return gruppeR;
    if (!attrappe || attrappeGeraet !== ext.device) {
      attrappeGeraet = ext.device;
      attrappe = ext.device.createBindGroup({ layout: ext.L.kachelR, entries: [{ binding: 5, resource: { buffer: ext.device.createBuffer({ size: 16, usage: GPUBufferUsage.STORAGE }) } }] });
    }
    return attrappe;
  }
  return { vorbereiten, zuweisen, abschliessen, rechnen, lesegruppe, get n() { return n; }, get aktiv() { return aktiv; }, stat, get belegt() { return karte.size; } };
}
