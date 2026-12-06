"""Meer nah prüfen – nur Chrome auf der RTX 5080 (Abbruch, wenn der Adapter nicht NVIDIA ist). Muster von spieler.py.
Aufruf: python werkzeug/boden/meer.py <Basis-URL> <Ausgabeordner> [stellen.json] [Regler-JSON]
Sucht (einmal, Ergebnis in stellen.json) eine Meeresstelle auf der Tagseite und eine Küste dort (Bisektion Wasser/Land entlang eines Strahls),
macht drei Bilder: 1-horizont (Augenhöhe, Blick zum Horizont), 2-kueste (Strand + Wellen, Blick zum Land), 3-ball (Spielball schwimmt),
misst ms je Bild (Zähler der Seite, Median) und die Wellenhöhe am Ball über die Zeit. Regler-JSON z. B. {"meerWellen": false} (wirkt auf alle Bilder).
Python mit Playwright: E:/Claude/Tools/holen/.venv/Scripts/python.exe."""
import sys, json, re, statistics, pathlib, os, math
from playwright.sync_api import sync_playwright

BASE = sys.argv[1].rstrip('/')
OUT = pathlib.Path(sys.argv[2]); OUT.mkdir(parents=True, exist_ok=True)
STELLEN = pathlib.Path(sys.argv[3]) if len(sys.argv) > 3 and sys.argv[3] else None
REGLER = json.loads(sys.argv[4]) if len(sys.argv) > 4 else {}
SEED = '12345678'
RM = 6371000.0
ARGS = ["--enable-unsafe-webgpu", "--force_high_performance_gpu", "--ignore-gpu-blocklist", "--mute-audio",
        "--disable-gpu-vsync", "--disable-frame-rate-limit"]

def ms(pg, n=int(os.environ.get('NSAMP', '8'))):
    if os.environ.get('MS') == '0': return None   # nur Bilder, keine Zeitmessung (Abstimmen)
    werte = []
    for _ in range(n):
        pg.wait_for_timeout(550)
        m = re.match(r"(\d+) fps · ([\d.]+) ms", pg.inner_text('#fps'))
        if m: werte.append(float(m.group(2)))
    return statistics.median(werte) if werte else None

with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=ARGS)
    vw, vh = (int(x) for x in os.environ.get("ANSICHT", "1280x720").split("x"))
    pg = b.new_page(viewport={"width": vw, "height": vh})
    pg.add_init_script("""(() => { const q = GPUQueue.prototype, s = q.submit; let offen = 0; const raf = window.requestAnimationFrame.bind(window);
      q.submit = function (c) { offen++; const r = s.call(this, c); this.onSubmittedWorkDone().then(() => { offen--; }); return r; };
      window.requestAnimationFrame = cb => offen >= 3 ? setTimeout(() => window.requestAnimationFrame(cb), 0) : raf(cb); })()""")
    fehler = []
    pg.on("console", lambda m: fehler.append(m.text[:400]) if m.type == "error" else None)
    pg.on("pageerror", lambda e: fehler.append(str(e)[:400]))
    pg.goto(f"{BASE}/index.html?body=rocky&seed={SEED}&quality={os.environ.get('QUAL', '1')}")
    ad = pg.evaluate("navigator.gpu.requestAdapter({powerPreference:'high-performance'}).then(a=>a.info.vendor+' '+a.info.architecture)")
    print("Adapter:", ad)
    if 'nvidia' not in ad.lower(): print("ABBRUCH: kein NVIDIA-Adapter"); b.close(); sys.exit(3)
    for _ in range(240):
        if pg.evaluate("!!window.planets"): break
        pg.wait_for_timeout(250)
    pg.evaluate("window.planets.finish()")
    pg.evaluate("window.planets.S.rotate = false; window.planets.S.spielerAus = true")   # sonst startet der Spielball unter 300 m von selbst
    for k, v in REGLER.items(): pg.evaluate(f"window.planets.set({json.dumps(k)}, {json.dumps(v)})")
    pg.evaluate("window.planets.finish()")
    pg.evaluate("(() => { let n = 0; const f = () => { window.planets.S.spin = 1 + (n++ % 2) * 1e-3; requestAnimationFrame(f); }; f(); })()")

    def stellen(yaw, pitch, hoehe=1.7, blick=-0.05, by=0.0, t=4):
        """Kamera hoehe m über dem Gelände/Meer an (yaw, pitch); Bodenhöhe aus csBoden braucht zwei Bilder"""
        for _ in range(4):
            pg.evaluate(f"(() => {{ const P = window.planets; const h = P.info && P.info.bodenGueltig ? P.info.bodenH : 0; P.shot({{ yaw: {yaw!r}, pitch: {pitch!r}, dist: 1 + {hoehe}/{RM} + h, time: {t}, blickPitch: {blick}, blickYaw: {by} }}); }})()")
            pg.wait_for_timeout(120)

    def hoehe_hier(yaw, pitch):
        stellen(yaw, pitch, 1.7)
        return pg.evaluate("window.planets.info.bodenH") * RM

    erg = {}
    if STELLEN and STELLEN.exists():
        st = json.loads(STELLEN.read_text())
    else:
        # Meer suchen: Höhe 0 m (Meeresspiegel oder darunter) auf der Tagseite
        meer = None
        for yaw, pitch in [(-0.92, -0.3), (-1.2, -0.2), (-1.0, 0.2), (-0.6, -0.5), (-1.5, 0.0), (-0.9, 0.35), (-1.3, -0.4), (-0.4, 0.2)]:
            if hoehe_hier(yaw, pitch) < 0.01: meer = (yaw, pitch); break
        print("Meer:", meer)
        # Küste: Raster aus Drehung/Neigung (aus 12 km Höhe gemessen wie boden.py), Nachbarpaare Wasser/Land nahe der Tagseite, dann Bisektion
        def klasse(y, pt):
            for _ in range(2):
                pg.evaluate(f"window.planets.shot({{ yaw: {y!r}, pitch: {pt!r}, dist: 1.002, time: 4 }})"); pg.wait_for_timeout(40)
            return pg.evaluate("window.planets.info.bodenH") * RM
        gitter = {}
        for i in range(0, 41):
            for j in range(-6, 7):
                y, pt = -2.2 + i * 0.07, j * 0.1
                gitter[(i, j)] = (y, pt, klasse(y, pt))
        paare = []
        for (i, j), (y, pt, h) in gitter.items():
            for di, dj in ((1, 0), (0, 1)):
                n = gitter.get((i + di, j + dj))
                if n and (h < 0.01) != (n[2] < 0.01): paare.append((abs(y + 1.0) + abs(pt), (y, pt, h), n))
        paare.sort(key=lambda x: x[0])
        kueste = None; besteSteil = 1e9
        for sc, A, B in paare[:30]:
            w, l = (A, B) if A[2] < 0.01 else (B, A)
            lo, hi = 0.0, 1.0
            for _ in range(24):
                mid = (lo + hi) / 2
                if klasse(w[0] + (l[0] - w[0]) * mid, w[1] + (l[1] - w[1]) * mid) > 0.02: hi = mid
                else: lo = mid
            dy, dp = (l[0] - w[0]), (l[1] - w[1])
            ang = math.atan2(dy * math.cos(w[1]), dp)
            c = [w[0] + dy * lo, w[1] + dp * lo]
            # Steilheit: Höhe 300 m landeinwärts (Strand sucht man mit niedriger Höhe dort)
            r = 300.0 / RM
            h300 = klasse(c[0] + r * math.sin(ang) / max(math.cos(c[1]), 0.2), c[1] + r * math.cos(ang))
            print("Küstenkandidat", [round(x, 4) for x in c], "Höhe 300 m landeinwärts", round(h300, 1))
            if abs(h300 - 40) < besteSteil: besteSteil = abs(h300 - 40); kueste = dict(meer=c, ang=ang, rWasser=0.0, h300=h300)   # Strand mit mäßigem Anstieg (~40 m auf 300 m), nicht Wüstenschelf
            if 20 < h300 < 70: break
        print("Küste:", kueste)
        st = dict(meer=meer, kueste=kueste)
        if STELLEN: STELLEN.write_text(json.dumps(st, indent=1))
    erg['stellen'] = st
    meer = st['meer']

    # 1. Horizont
    stellen(meer[0], meer[1], 1.7, -0.04)
    pg.wait_for_timeout(300)
    pg.screenshot(path=str(OUT / "1-horizont.png"))
    erg['ms_horizont'] = ms(pg)
    erg['kacheln_horizont'] = pg.evaluate("window.planets.info.kacheln")
    # 1b. höher: 12 m
    stellen(meer[0], meer[1], 12, -0.12)
    pg.screenshot(path=str(OUT / "1b-horizont-12m.png"))
    erg['ms_horizont_12m'] = ms(pg)

    if os.environ.get('NUR') and '2' not in os.environ['NUR']: k = None
    # 2. Küste: 10 m seewärts vom Wasser/Land-Übergang, Blick zum Land
    k = st.get('kueste') if (not os.environ.get('NUR') or '2' in os.environ['NUR']) else None
    if k:
        ang = k['ang']; c = k['meer']
        rs = k['rWasser'] - float(os.environ.get('KABST', '80')) / RM   # KABST m vor dem Übergang
        y, pt = c[0] + rs * math.sin(ang) / max(math.cos(c[1]), 0.2), c[1] + rs * math.cos(ang)
        by = math.atan2(math.sin(ang), math.cos(ang))     # Richtung zum Land: Osten = sin, Norden = cos
        stellen(y, pt, float(os.environ.get('KHOEHE', '6')), -0.05, by)
        pg.wait_for_timeout(300)
        pg.screenshot(path=str(OUT / "2-kueste.png"))
        erg['ms_kueste'] = ms(pg)
        erg['kacheln_kueste'] = pg.evaluate("window.planets.info.kacheln")

    # 3. Spielball im Meer
    if os.environ.get('NUR') and '3' not in os.environ['NUR']: print(json.dumps({k: v for k, v in erg.items() if k != 'stellen'})); b.close(); sys.exit(0)
    pg.evaluate("window.planets.set('spieler', false)")
    stellen(meer[0], meer[1], 1.7, -0.1, 0.0)
    pg.keyboard.press('b'); pg.wait_for_timeout(1500)
    i = pg.evaluate("window.planets.info"); erg['ball_wasser'] = i['ballWasser']
    pg.screenshot(path=str(OUT / "3-ball-0.png"))
    hs = []
    for _ in range(24):
        pg.wait_for_timeout(125); hs.append(round(pg.evaluate("window.planets.info.spieler.h"), 3))
    erg['ball_h_m_ueber_3s'] = hs
    pg.screenshot(path=str(OUT / "3-ball.png"))
    pg.keyboard.down('w'); pg.wait_for_timeout(1500); pg.keyboard.up('w'); pg.wait_for_timeout(200)
    pg.screenshot(path=str(OUT / "3-ball-schwimmt.png"))
    erg['ms_ball'] = ms(pg)
    print(json.dumps(erg, indent=1, ensure_ascii=False))
    (OUT / 'messung.json').write_text(json.dumps(erg, indent=1, ensure_ascii=False), encoding='utf-8')
    print("Konsolenfehler:", len(fehler)); [print("  ", f) for f in fehler[:8]]
    b.close()
