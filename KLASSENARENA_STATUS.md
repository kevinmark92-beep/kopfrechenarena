# Klassenarena LIVE

Arbeitszweig `klassenarena-live`, Basis `52537d4`. Die laufende Klasse bleibt auf dem bisherigen Stand. Keine Zugangsdaten oder echten Klassendaten ins Repository aufnehmen.

## Etappe 1

Der Git-Baum der Arbeitskopie entspricht dem Ausgangsstand. Die Klassenplattform wird über die Dateien unter `public/` und `cloudflare/worker.mjs` ausgeliefert. Die ältere Einzelversion im Hauptordner bleibt erhalten. Das vorhandene Login identifiziert die Lehrperson oder ein Kind. Die bestehenden Wochenziele verwenden aktive Sekunden je Fach. In der bisherigen Datenbank entspricht eine Installation einer Klasse.

Für die Arena gelten die bisherigen Rollen. Der Spielserver führt jeweils eine Runde pro Klasse, prüft Antworten, setzt die Zeit und verteilt nur die für die jeweilige Ansicht bestimmten Daten. Die Projektion erhält ausschliesslich den gemeinsamen Spielstand. Eine Simulation arbeitet im Browser mit erfundenen Profilen und bleibt von den Echtkonten getrennt.

## Reihenfolge und Prüfpunkte

1. Architektur prüfen und isolierten Entwicklungszweig einrichten. Erledigt.
2. Lehrpersonenbereich, Einladungen, Auswahl der Aufgaben, gemeinsamer Countdown, Pause, Auswertung und Testklasse. Als Nächstes die Spielregeln automatisiert testen.
3. Geheimes Bild mit Kacheln, Bildwahl und eigener Vorlage.
4. Calanda mit animierten Etappen und Gipfelbuch.
5. Bosskampf mit Serien und Gegnern.
6. Rennen mit Klasse, einer oder zwei Lehrpersonen, Teams und gespeicherten Fahrten. Gastzugang ohne Zugriff auf die Klassenverwaltung.
7. Fussball mit Angriffen, Abwehr, Penaltys, Teams und Turnier.
8. Tierkarten mit ausschliesslich echten Tieren, Album, dreisprachigem Wortschatz und Quiz. Bei Säugetieren ist das Ei eine Kartenverpackung.
9. Boni, Rekorde, Sammlung, Auswertungen und Verbindung zur bisherigen Lernstatistik.
10. Lokale Proben mit 22 und 30 Verbindungen, zwei Lehrpersonen und Wiederverbindung. Darstellung und bestehende Funktionen prüfen. Vor Freigabe Test in einer getrennten Umgebung.

Bisherige Prüfung: vollständiger Vergleich der Git-Bäume. Noch kein Laufzeittest. Keine produktive Änderung.

## Etappe 2a

Gemeinsame Spielregeln, Aufgaben aus der Lernplattform und die Wertung für fünf Rennvarianten sind vorbereitet. `node --test tests/live.test.mjs` prüft sechs Fälle mit synthetischen Daten. Als Nächstes folgen Netzwerk, Oberfläche und Browserproben. Die Varianten Geisterfahrt und Turnier sind noch offen.
