#!/bin/sh
# Protokoll- und Versionspflicht (AENDERUNGEN.md). Aufruf ohne Argument: gestagte Änderungen (pre-commit);
# mit Argument BASIS: Änderungen seit BASIS (Pull-Request-Prüfung auf GitHub).
if [ -n "$1" ]; then DATEIEN=$(git diff --name-only "$1"...HEAD); NEU=$(git diff "$1"...HEAD -- AENDERUNGEN.md | grep '^+' | grep -v '^+++')
else DATEIEN=$(git diff --cached --name-only); NEU=$(git diff --cached -- AENDERUNGEN.md | grep '^+' | grep -v '^+++'); fi
echo "$DATEIEN" | grep -q '^src/' || exit 0
echo "$DATEIEN" | grep -qx 'AENDERUNGEN.md' || { echo "Abgelehnt: src/ geändert, aber AENDERUNGEN.md nicht ergänzt (was, warum, wo, wie zurücknehmen)." >&2; exit 1; }
echo "$NEU" | grep -q 'Baustein:' || { echo "Abgelehnt: Der Eintrag in AENDERUNGEN.md nennt keinen Baustein (Zeile mit „Baustein: <name> vN“)." >&2; exit 1; }
if echo "$DATEIEN" | grep '^src/rocky/' | grep -vqx 'src/rocky/bausteine/versionen.js'; then
  echo "$DATEIEN" | grep -qx 'src/rocky/bausteine/versionen.js' || echo "$NEU" | grep -q 'ohne neue Version' || {
    echo "Abgelehnt: Verhalten geändert ohne neue Version in src/rocky/bausteine/versionen.js. Neue Version eintragen (alte bleibt wählbar) oder im Protokoll begründen: „ohne neue Version, weil …“." >&2; exit 1; }
fi
exit 0
