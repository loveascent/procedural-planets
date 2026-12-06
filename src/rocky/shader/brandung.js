// Quelle: eigene Umsetzung (Schaumlinien laufen auf den Strand, Wellenphase aus Zeit und Tiefe); CREDITS.md nennt keine fremde Vorlage.
// Wasser nah (meer_nah.js): kamm = ΣQ_i·w_i·A_i·sin(Φ_i) der Gerstner-Wellen (GPU Gems Gl. 12: 1 − kamm = N.z, groß = spitzer Kamm); eigene Heuristik:
// die Schaumstreifen am Strand wandern mit den Kämmen (kamm koppelt die Streifenphase), und auf offenem Meer schäumen nur die Kämme (Weißkappen),
// aufgebrochen vom Rauschwert nz der feinsten Lage. wn = Gewicht (0 = weit weg, alter Zweig).
// Baustein Brandung. Einhängepunkt: hook_brandung. Eigenes Feld U.Br.
export const BRANDUNG = /* wgsl */`
fn hook_brandung(col0: vec3f, d: vec3f, tm: f32, Esh: vec3f, muS: f32, skyAmb: vec3f, depth: f32, inland: bool, staerke: f32, kamm: f32, nz: f32, wn: f32) -> vec3f {
  var col = col0;
  let kr = wn * clamp(kamm * 4.0, -1.0, 1.0);
    let zb = depth / 0.006;
    if (staerke > 0.0 && zb < 1.0 && !inland) {
      let band = 1.0 - smoothstep(0.0, 1.0, zb);
      let wv = 0.5 + 0.5 * sin(zb * 18.85 - tm * 1.3 + snoise(d * 900.0) * 2.5) + 0.6 * kr;
      var foam = band * smoothstep(0.55, 0.95, wv) * 0.8 + (1.0 - smoothstep(0.0, 0.12, zb)) * 0.7 * (1.0 - 0.7 * wn);   // nah: kein Schaumteppich im Flachen, die Streifen laufen mit den Kämmen
      foam *= staerke * mix(0.6 + 0.4 * snoise(d * 2500.0 + tm * 0.4), clamp(0.6 + 0.7 * nz, 0.2, 1.0), wn);
      col = mix(col, vec3f(0.8) * Esh * max(muS, 0.0) / PI + skyAmb * 0.8, clamp(foam, 0.0, 1.0));
    }
    if (staerke > 0.0 && wn > 0.0 && !inland) {
      let kf = smoothstep(0.24, 0.40, kamm) * clamp(0.5 + 0.9 * nz, 0.0, 1.0) * staerke * wn;
      col = mix(col, vec3f(0.8) * Esh * max(muS, 0.0) / PI + skyAmb * 0.8, clamp(kf, 0.0, 1.0) * 0.8);
    }
  return col;
}
`;

// Brandung AUS: kein Schaum am Strand, keine Schaum-Rauschfunktionen. Wird statt BRANDUNG mitkompiliert.
export const BRANDUNG_AUS = /* wgsl */`
fn hook_brandung(col0: vec3f, d: vec3f, tm: f32, Esh: vec3f, muS: f32, skyAmb: vec3f, depth: f32, inland: bool, staerke: f32, kamm: f32, nz: f32, wn: f32) -> vec3f { return col0; }
`;
