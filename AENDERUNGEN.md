# Änderungsprotokoll (Pflicht für jeden Commit, der `src/` ändert)

Ein Hook (`.git/hooks/pre-commit`, gilt für alle Arbeitskopien) lehnt Commits mit Änderungen in `src/` ab, wenn diese Datei nicht mitgeändert wurde.
Eintrag je Änderung: **Datum – Was – Warum (wörtlicher Auftrag oder „Fehler von mir“) – Wo (Dateien) – Zurücknehmen (wie)**. Nichts ändern, was nicht bestellt ist; Zusatzverhalten (Auto-Start, neue Steuerung, neue Standardwerte) nie ungefragt.

## 2026-12-06
- **Alte Wellen (Modul „Wellen“, `modWaves`) wieder Standard an** – Auftrag: „funktionierende Version zurückholen, ohne das Neue kaputt zu reißen“. Befund im Verlauf: In v0.8.0 (e7b385d) war `modWaves: true`; am 26.11. in 6325655 („FPS-Fixes für schwache GPUs“) auf `false` gesetzt, ohne Auftrag – das sind die „heimlich entfernten“ Wellen. – `src/rocky/zustand/zustand.js` – Zurück: `modWaves: false`. Geprüft ohne Änderung: Gras ist bei gleicher Drehung bildgleich zu b36e064 (erste Grasversion); Ziehen ist bei Blickwinkel 0 derselbe Code wie vor dem Boden-Zoom (6325655). Ohne Vorgängerversion (neu zu bauen): Ball-Spawn, Zoomtiefe.
- **Gerstner-Wellen (meerWellen) Standard aus** – Auftrag: „die neuen Wellen haben keinen Regler, wo die Kugel schwimmt sind die falschen; die richtige Ebene sind die alten Wellen mit dem Regler“. Fehler von mir: Ich hatte die Gerstner-Wellen als „die verlorenen Wellen“ zurückgeholt; gemeint waren die alten (Modul „Wellen“, `modWaves`). – `src/rocky/zustand/zustand.js` – Zurück: `meerWellen: true`. OFFEN: Ziehen am Boden soll den Punkt unter der Maus festhalten („Boden anfassen und drehen“); Gras/untere Ebene auf die alte Wellenebene legen.
- **Blickwinkel wird im Orbit zurückgesetzt** – Auftrag: „wenn ich rein- und wieder rauszoome, ist die Planetendrehung wieder nicht intuitiv“. Vermutete Ursache (nicht bewiesen): `cam.blickYaw/blickPitch` (Umsehen, Rechtsklick/Umschalt+Ziehen) blieben nach dem Herauszoomen stehen, drehten die Zieh-Richtung und kippten die Ansicht. – `src/rocky/schleife/schleife.js` (Zeile vor `S.rotate`) – Zurück: Zeile streichen.
- **Planetendrehung bremst am Gelände statt an der Kugel** – Auftrag: „je näher man zoomt, desto langsamer dreht sich der Planet bis Stillstand“. Fehler: Die Bremse rechnete mit dem Abstand zur Kugel (`cam.dist − 1`), am Boden (Zoom bis Augenhöhe, 886574c) lief der Planet deshalb noch mit Tempo unter der Kamera weg („kein Stehen möglich“). – `src/rocky/schleife/schleife.js` (Zeile mit `S.spinZoom`) – Zurück: `- (S.boden && BODEN.gueltig ? BODEN.h : 0)` streichen.
- **Gerstner-Wellen zurück** – Auftrag: „es gab mal Wellen, heimlich entfernt, zurückholen“. Entfernt hatte sie ich am 26.11. (Revert 758bb10, wegen Schaumteppich an der Küste). Wieder drin: Cherry-Pick von 6406112, mit dem Höhen-Cache verbunden. Küste ungeprüft. – `kamera/wellen.js`, `shader/meer_nah.js`, `scene_vertex.js` (vsPatch), `udecl.js`, `zustand.js` (`meerWellen`), `regler.js`, `brandung.js`, `wasser.js`, `scene_planet.js` – Zurück: Schalter `meerWellen: false`.
- **Auto-Spielball und Höhen-Cache-Standard zurückgenommen** (PR #6) – Fehler von mir: beides nicht bestellt. – `schleife.js`, `zustand.js`.

## 2026-12-05 (nachgetragen)
- **Höhen-Cache Gelände** (Auftrag „5. klingt gut kannst du jetzt machen“) – `netz/kachelcache.js`, `scene_vertex.js`, `zeichnen.js`, Schalter `hoeheCache`. Standard jetzt aus.
- **Pfeiltasten + Auto-Ball** (Quickfix zu „WASD und Pfeile fehlen“) – Pfeiltasten bleiben, Auto-Ball ist wieder weg.

## Früher (aus dem Verlauf rekonstruiert)
- 26.11. Bodennähe: Ziehen = in Blickrichtung gehen (`blickYaw`), rechte Maustaste/Umschalt = umsehen, Zoom bis Augenhöhe (886574c, `kamera/kamera.js`).
