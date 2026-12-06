import { norm, cross } from '../logik/genau.js';

// Meer nah (CPU-Seite): Parameter der Gerstner-Wellen, Anker in double, Uniform-Werte und die Wellenhöhe am Spielball.
// Quellen (docs/QUELLEN-WASSER-TIERE.md):
//  - Gerstner-Summe (Position Gl. 9, Normale Gl. 10–12, Steilheit Q_i = Q/(w·A·n), Σ Q_i·w·A ≤ 1, Dispersion ω = √(g·2π/L)):
//    M. Finch, „Effective Water Simulation from Physical Models“, GPU Gems Kap. 1 (NVIDIA 2004). Die Phase dort ist w·D·P + φ·t, also laufen die
//    Wellen entgegen D; hier genauso.
//  - Die zwei feinen Lagen (laufendes Gradientenrauschen statt Normal-Map): Schichtung und Faktor 1,5 auf die Neigung aus three.js WaterMesh.js (MIT).
// Eigene Wahl (keine Quelle, nur Regler): Wellenlängen, Richtungen, Amplitudenverhältnis A/L, Steilheit Q, Lagen-Größen.
// Genauigkeit: die Welle hängt am Ort in METERN. Der Ort der Kamera wird in double als Koordinaten (X, Y) in einer Tangentialebene geführt:
//  azimutale Karte um einen Anker P (Entfernung ρ = Winkel·R auf dem Großkreis, Richtung t0 in der Ebene bei P), Achsen E, N bei P.
//  Die Achsen werden entlang des Großkreises parallel transportiert (Komponente längs t0 dreht mit dem Großkreis, die senkrechte bleibt).
//  Weiter als reanker (3 km) weg wird der Anker auf die Kamera gesetzt (X, Y laufen weiter), sodass kein Sprung entsteht. Im Shader kommt nur
//  der kleine Versatz q (Meter bis wenige 100 m) dazu; je Welle wird die Phase der Kamera hier in double gerechnet und mod 2π übergeben.
export const MW = {
  g: 9.81, Q: 0.5, aNom: 0.015,               // Q: Steilheit insgesamt (0..1); A = aNom·L (Wellenhöhe/Länge ≈ 0,03) mal Regler „Wellenhöhe“
  tiefe: 2500, vertexEnde: 300, pixelEnde: 60000, reanker: 3000,   // tiefe: Meter je Karteneinheit (wie wasser.js); Ausblenden in Metern
  wellen: [{ L: 36, th: 8 }, { L: 16, th: 30 }, { L: 7, th: -22 }, { L: 3, th: 50 }],   // Wellenlänge (m), Richtung (Grad, im Anker-Gitter)
  lagen: [{ s: 0.7, th: 35 }, { s: 3.2, th: -30 }],                                       // Rauschlagen: Zellgröße (m), Laufrichtung (Grad)
};
const TAU = 2 * Math.PI;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lin = (a, x, b, y) => [a[0] * x + b[0] * y, a[1] * x + b[1] * y, a[2] * x + b[2] * y];
const mod = (x, m) => ((x % m) + m) % m;
const glatt = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Zustand (Anker) und die Werte des letzten Bildes (für den Spielball)
const ST = { P: null, E: null, N: null, X: 0, Y: 0, ok: false, eHat: null, Rm: 6371000, sc: 1, w: [] };

// Vektor v (tangential bei P) entlang des Großkreises P → c um den Winkel sg transportieren; t0 = Einheitsrichtung bei P
function transport(v, t0, P, sg) {
  const a = dot(v, t0), tc = lin(t0, Math.cos(sg), P, -Math.sin(sg));
  return [v[0] + (tc[0] - t0[0]) * a, v[1] + (tc[1] - t0[1]) * a, v[2] + (tc[2] - t0[2]) * a];
}

// Uniform-Werte für dieses Bild (Lage UO aus udecl.js). eHat = Kamerarichtung im Planetenraum (double), zeit in s.
export function wellenFuellen(u, UO, eHat, zeit, S) {
  const an = !!(S.boden && S.meerWellen && S.meerHoehe > 0);
  u.fill(0, UO.Wn, UO.Wr + 8);
  ST.ok = false;
  if (!an) return;
  const Rm = S.radiusKm * 1000, sc = S.meerHoehe, n = MW.wellen.length;
  if (!ST.P) {
    const e = norm(cross([0, 1, 0], eHat));
    ST.P = eHat.slice(); ST.E = Number.isFinite(e[0]) && Math.hypot(...cross([0, 1, 0], eHat)) > 1e-9 ? e : [1, 0, 0]; ST.N = cross(eHat, ST.E); ST.X = ST.Y = 0;
  }
  const P = ST.P, cr = cross(P, eHat), sg = Math.atan2(Math.hypot(cr[0], cr[1], cr[2]), dot(P, eHat));
  let rho = sg * Rm, Xc = ST.X, Yc = ST.Y, Ec = ST.E, Nc = ST.N;
  if (sg > 1e-12) {
    const t0 = norm(lin(eHat, 1, P, -dot(P, eHat)));
    Xc += rho * dot(t0, ST.E); Yc += rho * dot(t0, ST.N);
    Ec = transport(ST.E, t0, P, sg); Nc = transport(ST.N, t0, P, sg);
  } else rho = 0;
  if (rho > MW.reanker) { ST.P = eHat.slice(); ST.E = Ec; ST.N = Nc; ST.X = Xc; ST.Y = Yc; }
  u.set([sc, Rm, MW.vertexEnde, MW.pixelEnde], UO.Wn);
  ST.w = [];
  for (let i = 0; i < n; i++) {
    const { L, th } = MW.wellen[i], r = th * Math.PI / 180, k = TAU / L, om = Math.sqrt(MW.g * k);   // Dispersion ω = √(g·2π/L)
    const D = lin(Ec, Math.cos(r), Nc, Math.sin(r));
    const A = MW.aNom * L * sc, Qi = MW.Q / (k * MW.aNom * L * n);     // Q_i = Q/(w·A·n) mit der Nenn-Amplitude; Σ Q_i·w·A = Q·Regler ≤ 1 bis Regler 2
    const geo = mod(k * (Math.cos(r) * Xc + Math.sin(r) * Yc), TAU);
    u.set([...D, k], UO.Wd + 4 * i);
    u.set([A, Qi, mod(geo + om * zeit, TAU), L], UO.We + 4 * i);
    ST.w.push({ D, k, om, A, Qi, L, geo });
  }
  u.set([...Ec, MW.lagen[0].s], UO.Wx); u.set([...Nc, MW.lagen[1].s], UO.Wy);
  MW.lagen.forEach((l, j) => {
    const r = l.th * Math.PI / 180, v = Math.sqrt(MW.g * 3 * l.s / TAU);   // Lauftempo einer Welle der Länge 3·Zelle: c = √(g·L/2π) (Tiefwasser, Dispersion wie oben)
    const cx = (Xc - Math.cos(r) * v * zeit) / l.s, cy = (Yc - Math.sin(r) * v * zeit) / l.s;
    const ix = Math.floor(cx), iy = Math.floor(cy);
    u.set([ix, iy, cx - ix, cy - iy], UO.Wr + 4 * j);
  });
  ST.ok = true; ST.eHat = eHat.slice(); ST.Rm = Rm; ST.sc = sc;
}

// Wellenhöhe (m) am Spielball: dieselbe Gerstner-Summe wie im Eckpunkt-Shader (meer_nah.js), gleiche Parameter. p = Ballrichtung (Planetenraum),
// tiefeKarte = Meerestiefe in Karteneinheiten (csBoden, Ausblenden zur Küste wie im Shader). Der Ball sitzt auf der verschobenen Fläche:
// der Ruheort xr der Fläche, die ihn trägt, folgt aus x = xr + Σ Q_i·A_i·D_i·cos(…) (Fixpunkt, 3 Schritte). null, wenn noch keine Werte da sind.
export function wellenHoeheBall(p, zeit, tiefeKarte) {
  if (!ST.ok) return null;
  const q = [p[0] - ST.eHat[0], p[1] - ST.eHat[1], p[2] - ST.eHat[2]], tm = Math.max(tiefeKarte, 0) * MW.tiefe;
  const ws = ST.w.map((w) => ({ w, ph: w.geo + w.om * zeit + w.k * ST.Rm * dot(q, w.D), g: w.A * glatt(0, 0.5 * w.L, tm) }));
  let xr = [0, 0, 0];
  for (let it = 0; it < 3; it++) {
    let d = [0, 0, 0];
    for (const { w, ph, g } of ws) { const c = w.Qi * g * Math.cos(ph + w.k * dot(w.D, xr)); d = [d[0] + w.D[0] * c, d[1] + w.D[1] * c, d[2] + w.D[2] * c]; }
    xr = [-d[0], -d[1], -d[2]];
  }
  let h = 0;
  for (const { w, ph, g } of ws) h += g * Math.sin(ph + w.k * dot(w.D, xr));
  return h;
}
