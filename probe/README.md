# Probeseite (nicht veröffentlicht)

Entwurf einer Verkaufsseite für PraxisSlot, gebaut nach den Mustern aus „magic-page-ki“ und von Hand angepasst (05.12.2026). Dieser Zweig wird **nicht** gemergt; GitHub Pages veröffentlicht nur `main`. Die Seite hat zusätzlich `noindex`.

- `index.html`, `probe.css`, `probe.js`: die Seite. Höhepunkt ist der Scroll-Abschnitt „So wird aus einer Absage kein Leerlauf“ (Kalender bleibt stehen, die abgesagte Stunde wird mit zwei Terminen neu belegt).
- `bilder/`: Bild „leere Stunde“, erzeugt mit der Bild-API von OpenAI (ADR-081 im Repository `praxisassistent`), ohne Personen und ohne Praxisdaten. Kennzeichnung von KI-Bildern offen (B31).
- Übrige Dateien (Schrift, `consent.js`, Rechtsseiten) sind Kopien aus dem Stand von M-05, damit der Ordner für sich allein läuft.
- Wartelisten-Formular: eigenes Formular im Look der Seite (`warteliste.js`), sendet direkt an rapidmail; kein iframe, kein Captcha mehr (Zweig `warteliste-formular`).

Ansehen lokal: im Ordner `probe/` `python3 -m http.server` starten und `http://localhost:8000` öffnen.
