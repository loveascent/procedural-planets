// Baustein Meer nah (Bodennähe): Gerstner-Wellen im Eckpunkt-Shader, zwei feine Rauschlagen im Pixel-Shader. Einhängepunkte: meerVertex (scene_vertex.js,
// vsPatch) und hook_meer_nah (scene_planet.js, Wasserzweig). Felder U.Wn … U.Wr, CPU-Seite in kamera/wellen.js (Parameter, Anker in double).
// Quellen (CREDITS.md, docs/QUELLEN-WASSER-TIERE.md):
//  - Gerstner-Wellen: Finch, GPU Gems Kap. 1 (NVIDIA 2004). Position Gl. 9: P = (x + Σ Q_i·A_i·D_i·cos(Φ_i), Σ A_i·sin(Φ_i)), Φ_i = w_i·D_i·P + φ_i·t.
//    Normale Gl. 10–12 (hier die Neigung gw = ΣD_i·w_i·A_i·cos(Φ_i) / (1 − ΣQ_i·w_i·A_i·sin(Φ_i)), also N ∝ Auf − gw), Steilheit Q_i, Dispersion ω = √(g·2π/L).
//  - Feine Lagen und Neigungsfaktor 1,5: three.js WaterMesh.js (MIT): vier laufende Lagen einer Normal-Map, normalize(noise.xzy · (1,5, 1, 1,5)).
//    Weil wir keine Bilddateien haben: Gradient-Rauschen mit Ableitung (Quilez, noised() in nah.js) statt der Normal-Map, nur zwei Lagen (Leistung).
//  - Rest wie in scene_planet.js: Schlick-Fresnel 0,02 + 0,98(1−cosθ)^5 und Sonnenglanz pow(·, 100)·2 aus WaterMesh.js, Tiefenfarbe aus wasser.js.
// Eigene Wahl (nicht aus einer Quelle): Ausblenden nach Abstand (Eckpunkte), Ausblenden der Welle nach Eckpunktabstand (nur, was ≥ 3–6 Eckpunkte je
// Wellenlänge hat) und nach Meerestiefe (Wellen gehen zur Küste gegen 0, volle Höhe ab L/2 Tiefe), Neigungsstärke der Lagen, Varianz unter Pixelgröße.
// Die Wellen-Neigung wird im Eckpunkt-Shader gerechnet und interpoliert (keine Schleife im Pixel-Shader).
export const MEER_NAH = /* wgsl */`
const MN_TIEFE = 2500.0;   // Meter je Karteneinheit der Tiefe (wie wasser.js: z = depth · 2500)
struct MnV { dis: vec3f, gw: vec3f, kamm: f32 }
// Phase der Welle i am Ort q (Planetenraum, Radien, relativ zur Kamera): Phase der Kamera (double, CPU) + k · Meter längs der Richtung
fn mnPhase(i: i32, q: vec3f) -> f32 { return U.We[i].z + U.Wd[i].w * (U.Wn.y * dot(q, U.Wd[i].xyz)); }
// Eckpunkt: Verschiebung dis (Planetenraum, Radien), Neigung gw und Kammwert kamm = ΣQ_i·w_i·A_i·sin(Φ_i). q = Ruheort relativ zur Kamera,
// d = Aufwärts, pixV = Eckpunktabstand (Bogenmaß), tiefe = Meerestiefe in Karteneinheiten (≤ 0: Land, nichts).
fn meerVertex(q: vec3f, d: vec3f, pixV: f32, tiefe: f32) -> MnV {
  var o = MnV(vec3f(0.0), vec3f(0.0), 0.0);
  if (U.Wn.x <= 0.0 || tiefe <= 0.0) { return o; }
  let Rm = U.Wn.y;
  let fern = 1.0 - smoothstep(0.5 * U.Wn.z, U.Wn.z, length(q) * Rm);
  if (fern <= 0.0) { return o; }
  let sp = max(pixV * Rm, 1e-3);
  let tm = tiefe * MN_TIEFE;
  var hv = vec3f(0.0);
  var hh = 0.0;
  var gs = vec3f(0.0);
  var sq = 0.0;
  for (var i = 0; i < 4; i++) {
    let L = U.We[i].w;
    let A = U.We[i].x * smoothstep(3.0, 6.0, L / sp) * smoothstep(0.0, 0.5 * L, tm) * fern;
    let ph = mnPhase(i, q);
    let c = cos(ph);
    let s = sin(ph);
    let WA = U.Wd[i].w * A;
    hv += U.Wd[i].xyz * (U.We[i].y * A * c);   // Gl. 9: Q_i · A_i · D_i · cos
    hh += A * s;                                // Gl. 9: A_i · sin
    gs += U.Wd[i].xyz * (WA * c);               // Gl. 12: Σ D_i · w_i · A_i · cos
    sq += U.We[i].y * WA * s;                   // Gl. 12: Σ Q_i · w_i · A_i · sin
  }
  o.dis = (hv + d * hh) / Rm;
  o.gw = gs / max(1.0 - sq, 0.05);
  o.kamm = sq;
  return o;
}

struct MeerOut { gw: vec3f, varSub: f32, kamm: f32, nz: f32, wn: f32 }
struct MnL { gw: vec3f, v: f32, nz: f32 }
// Eine feine Lage j: Zellgröße sz (m), Neigung sig (WaterMesh: ×1,5). Gradient-Rauschen in der Ebene (z fest); Neigung = sig · Ableitung nach der Zelle,
// Wert nz für Schaum-Aufbruch. Unter ~2 Pixeln je Zelle: Neigung aus, dafür Varianz v (geht in die Rauigkeit, wie varSub in hook_wellen).
fn mnLage(q: vec3f, j: i32, sz: f32, sig: f32, pixM: f32, seed: u32) -> MnL {
  let fade = smoothstep(2.0, 5.0, sz / pixM);
  let lp = U.Wr[j].zw + vec2f(dot(q, U.Wx.xyz), dot(q, U.Wy.xyz)) * (U.Wn.y / sz);
  let fl = floor(lp);
  let sn = nahNoised(vec3i(i32(U.Wr[j].x), i32(U.Wr[j].y), 0) + vec3i(vec2i(fl), 0), vec3f(lp - fl, 0.5), seed);
  let a = sig * 1.5 * U.Wn.x;
  return MnL((U.Wx.xyz * sn.y + U.Wy.xyz * sn.z) * (a * fade), a * a * 0.5 * (1.0 - fade), sn.x);
}
// Pixel: Neigung = Gerstner-Neigung aus dem Eckpunkt-Shader (wg.xyz, interpoliert) + zwei feine Lagen. q = Ruheort relativ zur Kamera (interpoliert),
// pix = Pixelgröße (Bogenmaß), dist = Abstand zur Kamera (Radien). wn = Gewicht des ganzen Bausteins (blendet nach Abstand aus, weit weg gilt der alte Zweig).
fn hook_meer_nah(q: vec3f, d: vec3f, wg: vec4f, pix: f32, dist: f32) -> MeerOut {
  var o = MeerOut(vec3f(0.0), 0.0, 0.0, 0.0, 0.0);
  let wn = 1.0 - smoothstep(0.33 * U.Wn.w, U.Wn.w, dist * U.Wn.y);
  if (U.Wn.x <= 0.0 || wn <= 0.0) { return o; }
  let pixM = max(pix * U.Wn.y, 1e-4);
  let l0 = mnLage(q, 0, U.Wx.w, 0.16, pixM, 0x9E3779B9u);
  let l1 = mnLage(q, 1, U.Wy.w, 0.12, pixM, 0x7F4A7C15u);
  var g = wg.xyz + l0.gw + l1.gw;
  g -= d * dot(g, d);
  o.gw = g * wn;
  o.varSub = (l0.v + l1.v) * wn;
  o.kamm = wg.w;
  o.nz = l0.nz;
  o.wn = wn;
  return o;
}
`;

// Meer nah AUS: keine Verschiebung, keine feinen Lagen (keine Schleife, kein Rauschen). Wird statt MEER_NAH mitkompiliert.
export const MEER_NAH_AUS = /* wgsl */`
struct MnV { dis: vec3f, gw: vec3f, kamm: f32 }
struct MeerOut { gw: vec3f, varSub: f32, kamm: f32, nz: f32, wn: f32 }
fn meerVertex(q: vec3f, d: vec3f, pixV: f32, tiefe: f32) -> MnV { return MnV(vec3f(0.0), vec3f(0.0), 0.0); }
fn hook_meer_nah(q: vec3f, d: vec3f, wg: vec4f, pix: f32, dist: f32) -> MeerOut { return MeerOut(vec3f(0.0), 0.0, 0.0, 0.0, 0.0); }
`;
