// Gras: alte Fassungen, wortgleich aus Git (nur zum Durchschalten im Menü, Baustein gras; bausteine/versionen.js).
// v1–v4 zeichnen ohne Rechen-Vorlauf: Bodenhöhe je Halmecke im Eckpunkt-Shader (vor fde78c1, 27.11.).

// v1: 886574c (26.11. 14:06)
const V1 = /* wgsl */`
fn grasMurmur33(s: vec3u) -> vec3u {
  let M = 0x5bd1e995u;
  var h = vec3u(1190494759u, 2147483647u, 3559788179u);
  var src = s * M; src ^= src >> vec3u(24u); src *= M;
  h *= M; h ^= vec3u(src.x); h *= M; h ^= vec3u(src.y); h *= M; h ^= vec3u(src.z);
  h ^= h >> vec3u(13u); h *= M; h ^= h >> vec3u(15u);
  return h;
}
fn grasHash3(c: vec2i, s: u32) -> vec3f {
  let h = grasMurmur33(vec3u(bitcast<u32>(c.x), bitcast<u32>(c.y), s));
  return bitcast<vec3f>((h & vec3u(0x007fffffu)) | vec3u(0x3f800000u)) - 1.0;
}
// noise12 aus Quick_Grass (Wertrauschen, smoothstep-Glättung), Werte −1 … 1; Gitter ganzzahlig
fn grasNoise12(p: vec2f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = smoothstep(vec2f(0.0), vec2f(1.0), f);
  let ii = vec2i(i);
  let a = grasHash3(ii, 7u).x; let b = grasHash3(ii + vec2i(1, 0), 7u).x;
  let c = grasHash3(ii + vec2i(0, 1), 7u).x; let d = grasHash3(ii + vec2i(1, 1), 7u).x;
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y) * 2.0 - 1.0;
}
fn grasRemap(v: f32, a: f32, b: f32, c: f32, d: f32) -> f32 { return mix(c, d, (v - a) / (b - a)); }
fn grasEaseOut(x: f32, t: f32) -> f32 { return 1.0 - pow(1.0 - x, t); }
fn grasEaseIn(x: f32, t: f32) -> f32 { return pow(x, t); }
// GLSL mat3(…) und WGSL mat3x3f(…) füllen beide spaltenweise: Spalten wie in common.glsl
fn grasRotX(t: f32) -> mat3x3f { let c = cos(t); let s = sin(t); return mat3x3f(vec3f(1.0, 0.0, 0.0), vec3f(0.0, c, -s), vec3f(0.0, s, c)); }
fn grasRotY(t: f32) -> mat3x3f { let c = cos(t); let s = sin(t); return mat3x3f(vec3f(c, 0.0, s), vec3f(0.0, 1.0, 0.0), vec3f(-s, 0.0, c)); }
fn grasRotAxis(ax: vec3f, angle: f32) -> mat3x3f {
  let a = normalize(ax); let s = sin(angle); let c = cos(angle); let oc = 1.0 - c;
  return mat3x3f(
    vec3f(oc * a.x * a.x + c, oc * a.x * a.y - a.z * s, oc * a.z * a.x + a.y * s),
    vec3f(oc * a.x * a.y + a.z * s, oc * a.y * a.y + c, oc * a.y * a.z - a.x * s),
    vec3f(oc * a.z * a.x - a.y * s, oc * a.y * a.z + a.x * s, oc * a.z * a.z + c));
}
const GRAS_SEG = 4u;            // Abschnitte je Halm (Quick_Grass: 6 nah, 1 fern)
const GRAS_VJE = 24u;           // Eckpunkte je Seite: 4 Abschnitte × 2 Dreiecke × 3
struct GV { @builtin(position) pos: vec4f, @location(0) col: vec3f, @location(1) n: vec3f, @location(2) d: vec3f, @location(3) hp: f32 }
@vertex fn vsGras(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> GV {
  var o: GV;
  let n = u32(U.Gp.w);
  let ix = ii % n;
  let iy = ii / n;
  let cell = bitcast<vec2i>(U.Gi.xy) + vec2i(i32(ix), i32(iy));
  let h1 = grasHash3(cell, 1u);
  let h2 = grasHash3(cell, 2u);
  // Fußpunkt: Zelle + Zufallsversatz, in Feldkoordinaten a, b ∈ [−½, ½]
  let ab = (vec2f(f32(ix), f32(iy)) + h1.xy) / f32(n) - vec2f(0.5);
  let dl = U.GDs.xyz * ab.x + U.GDt.xyz * ab.y + 0.5 * U.GDss.xyz * ab.x * ab.x + U.GDst.xyz * ab.x * ab.y + 0.5 * U.GDtt.xyz * ab.y * ab.y;
  let d = normalize(U.Gp.xyz + dl);
  let M = modelM();
  let Mi = transpose(M);
  let rel0 = M * dl + U.Gc.xyz;
  let k = bodenHoehe(d, Mi * rel0, 0.0, 1e-12, U.Bd.x);
  // Wächst hier Gras? Biomformel wie earthBiome (biom.js): Temperatur aus Breite und Höhe, Feuchte mit Zirkulation, Hang, Strand
  let F = toFace(d, vec3f(0.0), vec3f(0.0));
  let T = texFaceLod(tHm, F, U.T.x, 0.0);
  let sea = U.T.z;
  let elev = max(T.x - sea, 0.0);
  let lat = abs(d.y);
  let temp = 1.0 - 1.25 * pow(lat, 1.35) - elev * 1.6;
  let latDeg = asin(lat) * 57.2958;
  let circ = 0.35 * exp(-sq(latDeg / 10.0)) - 0.35 * exp(-sq((latDeg - 25.0) / 9.0)) + 0.15 * exp(-sq((latDeg - 55.0) / 12.0));
  let mN = clamp((T.y - U.Mq.x) / max(U.Mq.y - U.Mq.x, 1e-3), 0.0, 1.0);
  let moist = clamp(mN * 0.8 + circ + 0.08 - elev * 0.3, 0.0, 1.0);
  let g = T.z * F.jx + T.w * F.jy;
  let nL = normalize(d - U.L.x * 0.06 * g);
  let slope = 1.0 - dot(nL, d);
  var erlaubt = smoothstep(0.3, 0.46, moist) * smoothstep(0.12, 0.38, temp) * smoothstep(0.008, 0.012, elev) * (1.0 - smoothstep(0.1, 0.28, slope));
  if (T.x <= sea || U.Vk.z > 1.5 || U.Md.y < 0.5) { erlaubt = 0.0; }
  // Halm nach Quick_Grass
  let dist = length(M * (dl * (1.0 + k) + U.Gp.xyz * k) + U.Gc.xyz);   // Abstand zum Halmfuß auf dem Gelände (nicht zur Kugel)
  let lodFadeIn = smoothstep(U.Bd.w * 0.6, U.Bd.w, dist);
  let randomAngle = h1.z * 6.28318;
  let randomShade = grasRemap(h2.x, 0.0, 1.0, 0.5, 1.0);
  let randomHeight = grasRemap(h2.y, 0.0, 1.0, 0.75, 1.5) * (1.0 - lodFadeIn) * erlaubt;
  var randomLean = grasRemap(h2.z, 0.0, 1.0, 0.1, 0.4);
  let side = vi / GRAS_VJE;                      // 0 vorn, 1 hinten
  let t = vi % GRAS_VJE;
  let seg = t / 6u;
  var ecken = array<u32, 6>(0u, 1u, 2u, 2u, 1u, 3u);
  let ecke = ecken[t % 6u];
  let vid = seg * 2u + ecke;
  let xSide = f32(vid % 2u);
  let hp = f32(vid / 2u) / f32(GRAS_SEG);
  let zSide = 1.0 - 2.0 * f32(side);
  let tm = U.Bd.y;
  let wp = vec2f(cell % vec2i(4096)) * 0.15;     // Halmort in Metern für Wind (Gitter alle 4096 Zellen wiederholt)
  let leanAnimation = grasNoise12(vec2f(tm * 0.35) + wp * 137.423) * 0.1;
  let windDir = grasNoise12(wp * 0.05 + 0.05 * tm);
  let windNoise = grasNoise12(wp * 0.25 + tm * 1.0);
  var windLean = grasEaseIn(grasRemap(windNoise, -1.0, 1.0, 0.25, 1.0), 2.0) * 1.25 * hp;
  let windAxis = vec3f(cos(windDir), 0.0, sin(windDir));
  randomLean += leanAnimation;
  let curve = -randomLean * grasEaseIn(hp, 2.0);
  let H = U.Gi.z * randomHeight;
  let W = U.Gi.w * grasEaseOut(1.0 - hp, 2.0) * select(0.0, 1.0, randomHeight > 0.0);
  let gm = grasRotAxis(windAxis, windLean) * grasRotY(randomAngle);
  let lp = gm * (grasRotX(curve) * vec3f((xSide - 0.5) * W, hp * H, 0.0));
  let nf = gm * vec3f(0.0, 0.0, 1.0) * zSide;
  // örtlicher Rahmen: oben = d, Osten aus der Feld-Ableitung
  let ost = normalize(U.GDs.xyz - d * dot(U.GDs.xyz, d));
  let nord = cross(d, ost);
  let bp = lp.x * ost + lp.y * d + lp.z * nord;
  let rel = M * (dl * (1.0 + k) + U.Gp.xyz * k + bp) + U.Gc.xyz;
  o.pos = U.vpRel * vec4f(rel, 1.0);
  let b1 = vec3f(0.02, 0.075, 0.01); let b2 = vec3f(0.025, 0.1, 0.01);
  let t1 = vec3f(0.65, 0.8, 0.25); let t2 = vec3f(0.8, 0.9, 0.4);
  let base = mix(b1, b2, h1.x);
  let tip = mix(t1, t2, h1.y);
  o.col = mix(base, tip, grasEaseIn(hp, 4.0)) * randomShade;
  let nb = nf.x * ost + nf.y * d + nf.z * nord;
  o.n = normalize(mix(d, nb, 0.25));
  o.d = d;
  o.hp = hp;
  return o;
}
@fragment fn fsGras(vin: GV) -> @location(0) vec4f {
  let M = modelM();
  let sun = U.sun.xyz;
  let Lo = transpose(M) * sun;
  let muS = dot(vin.d, Lo);
  let E = hook_luft_sonne(U.At.x, muS) * U.sun.w;
  let day = smoothstep(-0.12, 0.25, muS);
  let skyAmb = vec3f(0.30, 0.45, 0.75) * U.L2.y * 0.25 * day * U.sun.w * hook_luft_durchlass(U.At.x, max(muS, 0.05));
  let NL = max(dot(normalize(vin.n), Lo), 0.0);
  let col = vin.col * (E * NL / PI + skyAmb * (0.5 + 0.5 * vin.hp));
  return vec4f(col, 1.0);
}

// wie GRAS_AUS (gras.js): v1/v2 hatten noch keinen dunklen Boden unter dem Gras; der Planet-Shader ruft den Haken heute immer auf
fn hook_gras_boden(alb: vec3f, d: vec3f, rel: vec3f) -> vec4f { return vec4f(alb, 0.0); }
`;

// v2: 0be29c1 (26.11. 21:20)
const V2 = /* wgsl */`
fn gpPcg(v: u32) -> u32 { let s = v * 747796405u + 2891336453u; let w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
fn gpRnd(c: vec2i, k: u32) -> f32 { return f32(gpPcg(gpPcg(u32(c.x) ^ (k * 0x9e3779b9u)) + u32(c.y))) / 4294967296.0; }
fn gpVn(p: vec2f) -> f32 { let i = vec2i(floor(p)); let f = fract(p); let w = f * f * (3.0 - 2.0 * f);
  return mix(mix(gpRnd(i, 7u), gpRnd(i + vec2i(1, 0), 7u), w.x), mix(gpRnd(i + vec2i(0, 1), 7u), gpRnd(i + vec2i(1, 1), 7u), w.x), w.y); }
struct GV { @builtin(position) pos: vec4f, @location(0) rel: vec3f, @location(1) n: vec3f, @location(2) c: vec4f, @location(3) d: vec3f }
@vertex fn vsGras(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> GV {
  var o: GV;
  o.pos = vec4f(0.0, 0.0, -2.0, 1.0);                 // verworfen (außerhalb), wie "return o" im Vorbild
  let n = u32(U.Gp.w);
  let CS = U.Gc.w;                                   // Zellgröße in Metern (Vorbild CS = 0,13)
  let mR = U.Gi.z;                                   // Meter → Radien
  let ix = ii % n;
  let iy = ii / n;
  let c = bitcast<vec2i>(U.Gi.xy) + vec2i(i32(ix), i32(iy));
  let jit = vec2f(gpRnd(c, 4u), gpRnd(c, 5u));
  let p = (vec2f(c % vec2i(65536)) + jit) * CS;      // Ort in Metern für Rauschen/Büschel (wiederholt sich alle 65536 Zellen)
  // Fußpunkt auf der Kugel: Feldkoordinaten a, b ∈ [−½, ½] → Taylor wie die Kacheln
  let ab = (vec2f(f32(ix), f32(iy)) + jit) / f32(n) - vec2f(0.5);
  let dl = U.GDs.xyz * ab.x + U.GDt.xyz * ab.y + 0.5 * U.GDss.xyz * ab.x * ab.x + U.GDst.xyz * ab.x * ab.y + 0.5 * U.GDtt.xyz * ab.y * ab.y;
  let d = normalize(U.Gp.xyz + dl);
  let M = modelM();
  let k = bodenHoehe(d, transpose(M) * (M * dl + U.Gc.xyz), 0.0, 1e-12, U.Bd.x);
  let base = M * (dl * (1.0 + k) + U.Gp.xyz * k) + U.Gc.xyz;   // Fußpunkt relativ zur Kamera (Welt, Radien)
  let dist = length(base) / mR;                      // Meter
  let dens = clamp(1.0 - (dist - 22.0) / 75.0, 0.06, 1.0);
  if (gpRnd(c, 3u) > dens || dist > 98.0) { return o; }
  let rc = U.vpRel * vec4f(base, 1.0);
  if (rc.w < -0.3 * mR || abs(rc.x) > rc.w * 1.35 + mR) { return o; }   // Frustum-Culling je Halm (Vorbild in Metern)
  // Wächst hier Gras? Biomformel wie earthBiome (biom.js)
  let F = toFace(d, vec3f(0.0), vec3f(0.0));
  let T = texFaceLod(tHm, F, U.T.x, 0.0);
  let sea = U.T.z;
  let elev = max(T.x - sea, 0.0);
  let lat = abs(d.y);
  let temp = 1.0 - 1.25 * pow(lat, 1.35) - elev * 1.6;
  let latDeg = asin(lat) * 57.2958;
  let circ = 0.35 * exp(-sq(latDeg / 10.0)) - 0.35 * exp(-sq((latDeg - 25.0) / 9.0)) + 0.15 * exp(-sq((latDeg - 55.0) / 12.0));
  let mN = clamp((T.y - U.Mq.x) / max(U.Mq.y - U.Mq.x, 1e-3), 0.0, 1.0);
  let moist = clamp(mN * 0.8 + circ + 0.08 - elev * 0.3, 0.0, 1.0);
  let gT = T.z * F.jx + T.w * F.jy;
  let slope = 1.0 - dot(normalize(d - U.L.x * 0.06 * gT), d);
  var erlaubt = smoothstep(0.3, 0.46, moist) * smoothstep(0.12, 0.38, temp) * smoothstep(0.008, 0.012, elev) * (1.0 - smoothstep(0.1, 0.28, slope));
  if (T.x <= sea || U.Vk.z > 1.5 || U.Md.y < 0.5) { erlaubt = 0.0; }
  if (erlaubt <= 0.0) { return o; }
  // Halm nach GrassGPU (gvs)
  let cc = vec2i(floor(p / 1.7));
  let away = p - (vec2f(cc) + vec2f(gpRnd(cc, 10u), gpRnd(cc, 11u))) * 1.7;
  let cd = length(away) / 1.7;
  let height = 0.62 * (0.75 + 0.5 * gpRnd(c, 1u)) * mix(0.5, 1.25, gpRnd(cc, 12u)) * (1.1 - 0.4 * cd) * (1.0 - smoothstep(80.0, 97.0, dist)) * erlaubt;
  let a = gpRnd(c, 0u) * 6.2832;
  let f = vec2f(-sin(a), cos(a));
  let s = vec2f(cos(a), sin(a));
  let dd = normalize(mix(f, normalize(away + vec2f(1e-4)), 0.45));
  let r2 = gpRnd(c, 2u);
  let wd = vec2f(0.8, 0.6);
  let Tz = U.Bd.y;
  let gust = gpVn(p * 0.045 - wd * Tz * 1.3) * 0.75 + gpVn(p * 0.13 - wd * Tz * 2.1) * 0.25;
  let bob = sin(Tz * (2.0 + gpRnd(c, 6u) * 2.5) + a * 6.0) * 0.05;
  let D = dd * (0.25 + 0.9 * r2 * r2) + wd * (gust * 0.9 + 0.12 + bob) * 0.5;
  let amt = min(length(D), 0.95);
  let t = select(f32(vi / 2u) / 7.0, 1.0, vi == 14u);
  let sx = select(f32(vi % 2u) * 2.0 - 1.0, 0.0, vi == 14u);
  let w = 0.045 * (0.8 + 0.4 * gpRnd(c, 7u)) / sqrt(dens) * pow(1.0 - t, 0.75);
  // örtlicher Rahmen am Fußpunkt: oben = d, Osten aus der Feld-Ableitung (Planetenraum)
  let ost = normalize(U.GDs.xyz - d * dot(U.GDs.xyz, d));
  let nord = cross(d, ost);
  let camL = transpose(M) * (-base);                 // Kamera vom Fußpunkt aus (Planetenraum)
  let vN = normalize(vec2f(dot(camL, ost), dot(camL, nord)) + vec2f(1e-9));
  let edge = pow(1.0 - abs(dot(vN, f)), 2.0);        // Sicht-Verdickung
  let off = s * sx * w + vec2f(-vN.y, vN.x) * sx * w * 0.6 * edge + D * t * t * height;
  let up = t * height * sqrt(1.0 - amt * amt);
  let bp = (off.x * ost + off.y * nord + up * d) * mR;
  let rel = base + M * bp;
  o.pos = U.vpRel * vec4f(rel, 1.0);
  o.rel = rel;
  let nl = normalize(normalize(f.x * ost + f.y * nord + t * amt * 1.2 * d) + (s.x * ost + s.y * nord) * sx * 0.7);   // gerundete Normale
  o.n = M * nl;
  o.c = vec4f(t, gpRnd(cc, 13u), gpVn(p * 0.03), cd);
  o.d = d;
  return o;
}
@fragment fn fsGras(i: GV) -> @location(0) vec4f {
  let M = modelM();
  let L = U.sun.xyz;
  let V = normalize(-i.rel);
  var n = normalize(i.n);
  if (dot(n, V) < 0.0) { n = -n; }
  let up = M * i.d;
  let t = max(i.c.x, 0.0);
  var alb = mix(vec3f(0.05, 0.14, 0.03), vec3f(0.28, 0.5, 0.1), pow(t, 0.8));
  alb = mix(alb, vec3f(0.5, 0.45, 0.1) * mix(0.3, 1.0, t), 0.3 * i.c.z * (0.5 + i.c.y));
  let ao = mix(0.2, 1.0, pow(t, 0.7)) * (1.1 - 0.3 * i.c.w);
  let diff = max((dot(n, L) + 0.4) / 1.4, 0.0);
  let tr = pow(max(dot(V, -L), 0.0), 3.0) * pow(t, 1.5);                            // Gegenlicht
  let sp = pow(max(dot(n, normalize(L + V)), 0.0), 40.0) * 0.12 * t;
  // Planetensonne und -himmel statt SC/amb des Vorbilds (gleiche Skala wie das Gelände: Bestrahlung / π)
  let muS = dot(i.d, transpose(M) * L);
  let E = hook_luft_sonne(U.At.x, muS) * U.sun.w / PI;
  let day = smoothstep(-0.12, 0.25, muS);
  let skyAmb = vec3f(0.30, 0.45, 0.75) * U.L2.y * 0.25 * day * U.sun.w * hook_luft_durchlass(U.At.x, max(muS, 0.05));
  let amb = skyAmb * mix(0.43, 1.0, dot(n, up) * 0.5 + 0.5);                         // Vorbild: amb nach n.y
  return vec4f(alb * (E * diff + amb + E * tr * 1.6) * ao + E * sp, 1.0);
}

// wie GRAS_AUS (gras.js): v1/v2 hatten noch keinen dunklen Boden unter dem Gras; der Planet-Shader ruft den Haken heute immer auf
fn hook_gras_boden(alb: vec3f, d: vec3f, rel: vec3f) -> vec4f { return vec4f(alb, 0.0); }
`;

// v3: 9074cbd (26.11. 21:27)
const V3 = /* wgsl */`
fn gpPcg(v: u32) -> u32 { let s = v * 747796405u + 2891336453u; let w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
fn gpRnd(c: vec2i, k: u32) -> f32 { return f32(gpPcg(gpPcg(u32(c.x) ^ (k * 0x9e3779b9u)) + u32(c.y))) / 4294967296.0; }
fn gpVn(p: vec2f) -> f32 { let i = vec2i(floor(p)); let f = fract(p); let w = f * f * (3.0 - 2.0 * f);
  return mix(mix(gpRnd(i, 7u), gpRnd(i + vec2i(1, 0), 7u), w.x), mix(gpRnd(i + vec2i(0, 1), 7u), gpRnd(i + vec2i(1, 1), 7u), w.x), w.y); }
// Wächst hier Gras (0 … 1)? Erdähnliche Biomformel wie earthBiome (biom.js): Temperatur, Feuchte mit Zirkulation, Hang, kein Strand
fn grasErlaubt(d: vec3f) -> f32 {
  let F = toFace(d, vec3f(0.0), vec3f(0.0));
  let T = texFaceLod(tHm, F, U.T.x, 0.0);
  let sea = U.T.z;
  let elev = max(T.x - sea, 0.0);
  let lat = abs(d.y);
  let temp = 1.0 - 1.25 * pow(lat, 1.35) - elev * 1.6;
  let latDeg = asin(lat) * 57.2958;
  let circ = 0.35 * exp(-sq(latDeg / 10.0)) - 0.35 * exp(-sq((latDeg - 25.0) / 9.0)) + 0.15 * exp(-sq((latDeg - 55.0) / 12.0));
  let mN = clamp((T.y - U.Mq.x) / max(U.Mq.y - U.Mq.x, 1e-3), 0.0, 1.0);
  let moist = clamp(mN * 0.8 + circ + 0.08 - elev * 0.3, 0.0, 1.0);
  let gT = T.z * F.jx + T.w * F.jy;
  let slope = 1.0 - dot(normalize(d - U.L.x * 0.06 * gT), d);
  if (T.x <= sea || U.Vk.z > 1.5 || U.Md.y < 0.5) { return 0.0; }
  return smoothstep(0.3, 0.46, moist) * smoothstep(0.12, 0.38, temp) * smoothstep(0.008, 0.012, elev) * (1.0 - smoothstep(0.1, 0.28, slope));
}
// Boden unter dem Gras: wie GrassGPU bfs – nah (0,03; 0,06; 0,015), ab 50–100 m gmean·0,8 (gmean: mix((0,07; 0,16; 0,035), (0,2; 0,24; 0,06), Rauschen ~33 m)),
// sonst sieht man zwischen den Halmen den hellen Biom-Boden (gemessen: 27 % Lücke gegen 4–6 % in den Vergleichsfotos)
// Rückgabe: (Albedo, Anteil Gras 0…1) – unter dem Gras ist der Boden matt (Glanz des Geländes bei flacher Sonne machte ihn hellgrau)
fn hook_gras_boden(alb: vec3f, d: vec3f, rel: vec3f) -> vec4f {
  if (U.Bd.z < 0.5 || U.Nf.w < 0.5 || U.Gi.z <= 0.0) { return vec4f(alb, 0.0); }
  let dist = length(rel) / U.Gi.z;
  // wie GrassGPU bfs: hinter dem Halmfeld (ab 50–100 m) bleibt der Boden grasfarben (gmean·0,8); ausgeblendet erst in 3–6 km
  let nah = 1.0 - smoothstep(3000.0, 6000.0, dist);
  if (nah <= 0.0) { return vec4f(alb, 0.0); }
  let e = grasErlaubt(d);
  let gmean = mix(vec3f(0.07, 0.16, 0.035), vec3f(0.2, 0.24, 0.06), snoise(d / (U.Gi.z * 33.0)) * 0.5 + 0.5);
  let gm = mix(vec3f(0.03, 0.06, 0.015), gmean * 0.8, smoothstep(50.0, 100.0, dist));   // GrassGPU bfs: nah sehr dunkel (Halmschatten)
  return vec4f(mix(alb, gm, e * nah), e * nah);
}
struct GV { @builtin(position) pos: vec4f, @location(0) rel: vec3f, @location(1) n: vec3f, @location(2) c: vec4f, @location(3) d: vec3f }
@vertex fn vsGras(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> GV {
  var o: GV;
  o.pos = vec4f(0.0, 0.0, -2.0, 1.0);                 // verworfen (außerhalb), wie "return o" im Vorbild
  let n = u32(U.Gp.w);
  let CS = U.Gc.w;                                   // Zellgröße in Metern (Vorbild CS = 0,13)
  let mR = U.Gi.z;                                   // Meter → Radien
  let ix = ii % n;
  let iy = ii / n;
  let c = bitcast<vec2i>(U.Gi.xy) + vec2i(i32(ix), i32(iy));
  let jit = vec2f(gpRnd(c, 4u), gpRnd(c, 5u));
  let p = (vec2f(c % vec2i(65536)) + jit) * CS;      // Ort in Metern für Rauschen/Büschel (wiederholt sich alle 65536 Zellen)
  // Fußpunkt auf der Kugel: Feldkoordinaten a, b ∈ [−½, ½] → Taylor wie die Kacheln
  let ab = (vec2f(f32(ix), f32(iy)) + jit) / f32(n) - vec2f(0.5);
  let dl = U.GDs.xyz * ab.x + U.GDt.xyz * ab.y + 0.5 * U.GDss.xyz * ab.x * ab.x + U.GDst.xyz * ab.x * ab.y + 0.5 * U.GDtt.xyz * ab.y * ab.y;
  let d = normalize(U.Gp.xyz + dl);
  let M = modelM();
  let k = bodenHoehe(d, transpose(M) * (M * dl + U.Gc.xyz), 0.0, 1e-12, U.Bd.x);
  let base = M * (dl * (1.0 + k) + U.Gp.xyz * k) + U.Gc.xyz;   // Fußpunkt relativ zur Kamera (Welt, Radien)
  let dist = length(base) / mR;                      // Meter
  let dens = clamp(1.0 - (dist - 22.0) / 75.0, 0.06, 1.0);
  if (gpRnd(c, 3u) > dens || dist > 98.0) { return o; }
  let rc = U.vpRel * vec4f(base, 1.0);
  if (rc.w < -0.3 * mR || abs(rc.x) > rc.w * 1.35 + mR) { return o; }   // Frustum-Culling je Halm (Vorbild in Metern)
  let erlaubt = grasErlaubt(d);
  if (erlaubt <= 0.0) { return o; }
  // Halm nach GrassGPU (gvs)
  let cc = vec2i(floor(p / 1.7));
  let away = p - (vec2f(cc) + vec2f(gpRnd(cc, 10u), gpRnd(cc, 11u))) * 1.7;
  let cd = length(away) / 1.7;
  let height = 0.62 * (0.75 + 0.5 * gpRnd(c, 1u)) * mix(0.5, 1.25, gpRnd(cc, 12u)) * (1.1 - 0.4 * cd) * (1.0 - smoothstep(80.0, 97.0, dist)) * erlaubt;
  let a = gpRnd(c, 0u) * 6.2832;
  let f = vec2f(-sin(a), cos(a));
  let s = vec2f(cos(a), sin(a));
  let dd = normalize(mix(f, normalize(away + vec2f(1e-4)), 0.45));
  let r2 = gpRnd(c, 2u);
  let wd = vec2f(0.8, 0.6);
  let Tz = U.Bd.y;
  let gust = gpVn(p * 0.045 - wd * Tz * 1.3) * 0.75 + gpVn(p * 0.13 - wd * Tz * 2.1) * 0.25;
  let bob = sin(Tz * (2.0 + gpRnd(c, 6u) * 2.5) + a * 6.0) * 0.05;
  let D = dd * (0.25 + 0.9 * r2 * r2) + wd * (gust * 0.9 + 0.12 + bob) * 0.5;
  let amt = min(length(D), 0.95);
  let t = select(f32(vi / 2u) / 7.0, 1.0, vi == 14u);
  let sx = select(f32(vi % 2u) * 2.0 - 1.0, 0.0, vi == 14u);
  let w = 0.045 * (0.8 + 0.4 * gpRnd(c, 7u)) / sqrt(dens) * pow(1.0 - t, 0.75);
  // örtlicher Rahmen am Fußpunkt: oben = d, Osten aus der Feld-Ableitung (Planetenraum)
  let ost = normalize(U.GDs.xyz - d * dot(U.GDs.xyz, d));
  let nord = cross(d, ost);
  let camL = transpose(M) * (-base);                 // Kamera vom Fußpunkt aus (Planetenraum)
  let vN = normalize(vec2f(dot(camL, ost), dot(camL, nord)) + vec2f(1e-9));
  let edge = pow(1.0 - abs(dot(vN, f)), 2.0);        // Sicht-Verdickung
  let off = s * sx * w + vec2f(-vN.y, vN.x) * sx * w * 0.6 * edge + D * t * t * height;
  let up = t * height * sqrt(1.0 - amt * amt);
  let bp = (off.x * ost + off.y * nord + up * d) * mR;
  let rel = base + M * bp;
  o.pos = U.vpRel * vec4f(rel, 1.0);
  o.rel = rel;
  let nl = normalize(normalize(f.x * ost + f.y * nord + t * amt * 1.2 * d) + (s.x * ost + s.y * nord) * sx * 0.7);   // gerundete Normale
  o.n = M * nl;
  o.c = vec4f(t, gpRnd(cc, 13u), gpVn(p * 0.03), cd);
  o.d = d;
  return o;
}
@fragment fn fsGras(i: GV) -> @location(0) vec4f {
  let M = modelM();
  let L = U.sun.xyz;
  let V = normalize(-i.rel);
  var n = normalize(i.n);
  if (dot(n, V) < 0.0) { n = -n; }
  let up = M * i.d;
  let t = max(i.c.x, 0.0);
  var alb = mix(vec3f(0.05, 0.14, 0.03), vec3f(0.28, 0.5, 0.1), pow(t, 0.8));
  alb = mix(alb, vec3f(0.5, 0.45, 0.1) * mix(0.3, 1.0, t), 0.3 * i.c.z * (0.5 + i.c.y));
  let ao = mix(0.2, 1.0, pow(t, 0.7)) * (1.1 - 0.3 * i.c.w);
  let diff = max((dot(n, L) + 0.4) / 1.4, 0.0);
  let tr = pow(max(dot(V, -L), 0.0), 3.0) * pow(t, 1.5);                            // Gegenlicht
  let sp = pow(max(dot(n, normalize(L + V)), 0.0), 40.0) * U.Gi.w * t;   // Glanz (Vorbild 0,12; Regler grasGlanz)
  // Planetensonne und -himmel statt SC/amb des Vorbilds (gleiche Skala wie das Gelände: Bestrahlung / π)
  let muS = dot(i.d, transpose(M) * L);
  let E = hook_luft_sonne(U.At.x, muS) * U.sun.w / PI * U.Bd.w;   // Bd.w: Regler grasLicht
  let day = smoothstep(-0.12, 0.25, muS);
  // Himmelslicht: Stärke vom Planetenhimmel, Farbe wie im Vorbild (warm unten, blau oben) – vorher rein blau → Farbton 125° statt 86–106°
  let skyL = 0.25 * U.L2.y * day * U.sun.w * dot(hook_luft_durchlass(U.At.x, max(muS, 0.05)), vec3f(0.2126, 0.7152, 0.0722)) * U.Bd.w;
  let amb = skyL * mix(vec3f(0.12, 0.10, 0.07), vec3f(0.28, 0.4, 0.62), dot(n, up) * 0.5 + 0.5) / 0.37;
  return vec4f(alb * (E * diff + amb + E * tr * 1.6) * ao + E * sp, 1.0);
}
`;

// v4: c707672 (26.11. 22:09)
const V4 = /* wgsl */`
fn gpPcg(v: u32) -> u32 { let s = v * 747796405u + 2891336453u; let w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
fn gpRnd(c: vec2i, k: u32) -> f32 { return f32(gpPcg(gpPcg(u32(c.x) ^ (k * 0x9e3779b9u)) + u32(c.y))) / 4294967296.0; }
fn gpVn(p: vec2f) -> f32 { let i = vec2i(floor(p)); let f = fract(p); let w = f * f * (3.0 - 2.0 * f);
  return mix(mix(gpRnd(i, 7u), gpRnd(i + vec2i(1, 0), 7u), w.x), mix(gpRnd(i + vec2i(0, 1), 7u), gpRnd(i + vec2i(1, 1), 7u), w.x), w.y); }
// Wächst hier Gras (0 … 1)? Erdähnliche Biomformel wie earthBiome (biom.js): Temperatur, Feuchte mit Zirkulation, Hang, kein Strand
fn grasErlaubt(d: vec3f) -> f32 {
  let F = toFace(d, vec3f(0.0), vec3f(0.0));
  let T = texFaceLod(tHm, F, U.T.x, 0.0);
  let sea = U.T.z;
  let elev = max(T.x - sea, 0.0);
  let lat = abs(d.y);
  let temp = 1.0 - 1.25 * pow(lat, 1.35) - elev * 1.6;
  let latDeg = asin(lat) * 57.2958;
  let circ = 0.35 * exp(-sq(latDeg / 10.0)) - 0.35 * exp(-sq((latDeg - 25.0) / 9.0)) + 0.15 * exp(-sq((latDeg - 55.0) / 12.0));
  let mN = clamp((T.y - U.Mq.x) / max(U.Mq.y - U.Mq.x, 1e-3), 0.0, 1.0);
  let moist = clamp(mN * 0.8 + circ + 0.08 - elev * 0.3, 0.0, 1.0);
  let gT = T.z * F.jx + T.w * F.jy;
  let slope = 1.0 - dot(normalize(d - U.L.x * 0.06 * gT), d);
  if (T.x <= sea || U.Vk.z > 1.5 || U.Md.y < 0.5) { return 0.0; }
  return smoothstep(0.3, 0.46, moist) * smoothstep(0.12, 0.38, temp) * smoothstep(0.008, 0.012, elev) * (1.0 - smoothstep(0.1, 0.28, slope));
}
// Boden unter dem Gras: wie GrassGPU bfs – nah (0,03; 0,06; 0,015), ab 50–100 m gmean·0,8 (gmean: mix((0,07; 0,16; 0,035), (0,2; 0,24; 0,06), Rauschen ~33 m)),
// sonst sieht man zwischen den Halmen den hellen Biom-Boden (gemessen: 27 % Lücke gegen 4–6 % in den Vergleichsfotos)
// Rückgabe: (Albedo, Anteil Gras 0…1) – unter dem Gras ist der Boden matt (Glanz des Geländes bei flacher Sonne machte ihn hellgrau)
fn hook_gras_boden(alb: vec3f, d: vec3f, rel: vec3f) -> vec4f {
  if (U.Bd.z < 0.5 || U.Nf.w < 0.5 || U.Gi.z <= 0.0) { return vec4f(alb, 0.0); }
  let dist = length(rel) / U.Gi.z;
  // wie GrassGPU bfs: hinter dem Halmfeld (ab 50–100 m) bleibt der Boden grasfarben (gmean·0,8); ausgeblendet erst in 3–6 km
  let nah = 1.0 - smoothstep(3000.0, 6000.0, dist);
  if (nah <= 0.0) { return vec4f(alb, 0.0); }
  let e = grasErlaubt(d);
  let gmean = mix(vec3f(0.07, 0.16, 0.035), vec3f(0.2, 0.24, 0.06), snoise(d / (U.Gi.z * 33.0)) * 0.5 + 0.5);
  let gm = mix(vec3f(0.03, 0.06, 0.015), gmean * 0.8, smoothstep(50.0, 100.0, dist));   // GrassGPU bfs: nah sehr dunkel (Halmschatten)
  return vec4f(mix(alb, gm, e * nah), e * nah);
}
struct GV { @builtin(position) pos: vec4f, @location(0) rel: vec3f, @location(1) n: vec3f, @location(2) c: vec4f, @location(3) d: vec3f }
@vertex fn vsGras(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> GV {
  var o: GV;
  o.pos = vec4f(0.0, 0.0, -2.0, 1.0);                 // verworfen (außerhalb), wie "return o" im Vorbild
  let n = u32(U.Gp.w);
  let CS = U.Gc.w;                                   // Zellgröße in Metern (Vorbild CS = 0,13)
  let mR = U.Gi.z;                                   // Meter → Radien
  let ix = ii % n;
  let iy = ii / n;
  let c = bitcast<vec2i>(U.Gi.xy) + vec2i(i32(ix), i32(iy));
  let jit = vec2f(gpRnd(c, 4u), gpRnd(c, 5u));
  let p = (vec2f(c % vec2i(65536)) + jit) * CS;      // Ort in Metern für Rauschen/Büschel (wiederholt sich alle 65536 Zellen)
  // Fußpunkt auf der Kugel: Feldkoordinaten a, b ∈ [−½, ½] → Taylor wie die Kacheln
  let ab = (vec2f(f32(ix), f32(iy)) + jit) / f32(n) - vec2f(0.5);
  let dl = U.GDs.xyz * ab.x + U.GDt.xyz * ab.y + 0.5 * U.GDss.xyz * ab.x * ab.x + U.GDst.xyz * ab.x * ab.y + 0.5 * U.GDtt.xyz * ab.y * ab.y;
  let d = normalize(U.Gp.xyz + dl);
  let M = modelM();
  let k = bodenHoehe(d, transpose(M) * (M * dl + U.Gc.xyz), 0.0, 1e-12, U.Bd.x);
  let base = M * (dl * (1.0 + k) + U.Gp.xyz * k) + U.Gc.xyz;   // Fußpunkt relativ zur Kamera (Welt, Radien)
  let dist = length(base) / mR;                      // Meter
  let dens = clamp(1.0 - (dist - 22.0) / 75.0, 0.06, 1.0);
  if (gpRnd(c, 3u) > dens || dist > 98.0) { return o; }
  let rc = U.vpRel * vec4f(base, 1.0);
  if (rc.w < -0.3 * mR || abs(rc.x) > rc.w * 1.35 + mR) { return o; }   // Frustum-Culling je Halm (Vorbild in Metern)
  let erlaubt = grasErlaubt(d);
  if (erlaubt <= 0.0) { return o; }
  // Halm nach GrassGPU (gvs)
  let cc = vec2i(floor(p / 1.7));
  let away = p - (vec2f(cc) + vec2f(gpRnd(cc, 10u), gpRnd(cc, 11u))) * 1.7;
  let cd = length(away) / 1.7;
  var height = 0.62 * (0.75 + 0.5 * gpRnd(c, 1u)) * mix(0.5, 1.25, gpRnd(cc, 12u)) * (1.1 - 0.4 * cd) * (1.0 - smoothstep(80.0, 97.0, dist)) * erlaubt;
  let a = gpRnd(c, 0u) * 6.2832;
  let f = vec2f(-sin(a), cos(a));
  let s = vec2f(cos(a), sin(a));
  let dd = normalize(mix(f, normalize(away + vec2f(1e-4)), 0.45));
  let r2 = gpRnd(c, 2u);
  let wd = vec2f(0.8, 0.6);
  let Tz = U.Bd.y;
  let gust = gpVn(p * 0.045 - wd * Tz * 1.3) * 0.75 + gpVn(p * 0.13 - wd * Tz * 2.1) * 0.25;
  let bob = sin(Tz * (2.0 + gpRnd(c, 6u) * 2.5) + a * 6.0) * 0.05;
  var D = dd * (0.25 + 0.9 * r2 * r2) + wd * (gust * 0.9 + 0.12 + bob) * 0.5;
  // örtlicher Rahmen am Fußpunkt: oben = d, Osten aus der Feld-Ableitung (Planetenraum)
  let ost = normalize(U.GDs.xyz - d * dot(U.GDs.xyz, d));
  let nord = cross(d, ost);
  // Spielball: Halme weichen aus. Quelle: Quick_Grass, public/shaders/grass-lighting-model-vsh.glsl (MIT, © 2023 simondevyoutube):
  // playerFalloff = smoothstep(2.5, 1.0, Abstand Halm–Spieler in der Ebene); dort neigt sich der Halm um playerLeanAngle (0,2 rad) zum Spieler hin.
  // Hier (Auftrag): weg vom Ball, stärker: Biegung D += Richtung weg · falloff · 1,2, Höhe · (1 − 0,6 · falloff).
  if (U.Sa.w > 0.5) {
    let rb = transpose(M) * (base - U.Sp.xyz) / mR;   // Ball → Halmfuß in Metern (Planetenraum)
    let aw = vec2f(dot(rb, ost), dot(rb, nord));
    let fo = smoothstep(2.5, 1.0, length(aw));
    D += normalize(aw + vec2f(1e-6)) * fo * 1.2;
    height *= 1.0 - 0.6 * fo;
  }
  let amt = min(length(D), 0.95);
  let t = select(f32(vi / 2u) / 7.0, 1.0, vi == 14u);
  let sx = select(f32(vi % 2u) * 2.0 - 1.0, 0.0, vi == 14u);
  let w = 0.045 * (0.8 + 0.4 * gpRnd(c, 7u)) / sqrt(dens) * pow(1.0 - t, 0.75);
  let camL = transpose(M) * (-base);                 // Kamera vom Fußpunkt aus (Planetenraum)
  let vN = normalize(vec2f(dot(camL, ost), dot(camL, nord)) + vec2f(1e-9));
  let edge = pow(1.0 - abs(dot(vN, f)), 2.0);        // Sicht-Verdickung
  let off = s * sx * w + vec2f(-vN.y, vN.x) * sx * w * 0.6 * edge + D * t * t * height;
  let up = t * height * sqrt(1.0 - amt * amt);
  let bp = (off.x * ost + off.y * nord + up * d) * mR;
  let rel = base + M * bp;
  o.pos = U.vpRel * vec4f(rel, 1.0);
  o.rel = rel;
  let nl = normalize(normalize(f.x * ost + f.y * nord + t * amt * 1.2 * d) + (s.x * ost + s.y * nord) * sx * 0.7);   // gerundete Normale
  o.n = M * nl;
  o.c = vec4f(t, gpRnd(cc, 13u), gpVn(p * 0.03), cd);
  o.d = d;
  return o;
}
@fragment fn fsGras(i: GV) -> @location(0) vec4f {
  let M = modelM();
  let L = U.sun.xyz;
  let V = normalize(-i.rel);
  var n = normalize(i.n);
  if (dot(n, V) < 0.0) { n = -n; }
  let up = M * i.d;
  let t = max(i.c.x, 0.0);
  var alb = mix(vec3f(0.05, 0.14, 0.03), vec3f(0.28, 0.5, 0.1), pow(t, 0.8));
  alb = mix(alb, vec3f(0.5, 0.45, 0.1) * mix(0.3, 1.0, t), 0.3 * i.c.z * (0.5 + i.c.y));
  let ao = mix(0.2, 1.0, pow(t, 0.7)) * (1.1 - 0.3 * i.c.w);
  let diff = max((dot(n, L) + 0.4) / 1.4, 0.0);
  let tr = pow(max(dot(V, -L), 0.0), 3.0) * pow(t, 1.5);                            // Gegenlicht
  let sp = pow(max(dot(n, normalize(L + V)), 0.0), 40.0) * U.Gi.w * t;   // Glanz (Vorbild 0,12; Regler grasGlanz)
  // Planetensonne und -himmel statt SC/amb des Vorbilds (gleiche Skala wie das Gelände: Bestrahlung / π)
  let muS = dot(i.d, transpose(M) * L);
  let E = hook_luft_sonne(U.At.x, muS) * U.sun.w / PI * U.Bd.w;   // Bd.w: Regler grasLicht
  let day = smoothstep(-0.12, 0.25, muS);
  // Himmelslicht: Stärke vom Planetenhimmel, Farbe wie im Vorbild (warm unten, blau oben) – vorher rein blau → Farbton 125° statt 86–106°
  let skyL = 0.25 * U.L2.y * day * U.sun.w * dot(hook_luft_durchlass(U.At.x, max(muS, 0.05)), vec3f(0.2126, 0.7152, 0.0722)) * U.Bd.w;
  let amb = skyL * mix(vec3f(0.12, 0.10, 0.07), vec3f(0.28, 0.4, 0.62), dot(n, up) * 0.5 + 0.5) / 0.37;
  return vec4f(alb * (E * diff + amb + E * tr * 1.6) * ao + E * sp, 1.0);
}
`;

export const GRAS_ALT = { v1: V1, v2: V2, v3: V3, v4: V4 };
