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

## Etappe 2b

Der neue Endpunkt /api/live verbindet angemeldete Profile mit dem Klassenraum. Einmalige Gastcodes gelten nur für die zweite Lehrperson der aktuellen Runde. Räume sind an den bestehenden Klassenschlüssel gebunden. Die Instanz speichert den aktuellen Spielstand für höchstens zwei Stunden. Eine Lehrperson kann die Runde vorher schliessen.

Lokale Probe mit Wrangler 4.177.0, temporärer D1 und erfundenen Konten bestanden. Je 22 und 30 gleichzeitige Kinderverbindungen plus zwei Lehrpersonen. Beitritt per Gastcode, 24 bzw. 32 Antworten, relativer Gleichstand, Pause, Wiederverbindung mit korrektem Punktestand, Fortsetzen und Abbruch geprüft. Nächster Schritt ist die Browseroberfläche. Keine Tests am produktiven System.
## Erster spielbarer Stand

Die Hauptansicht der Lernplattform bietet im Lehrpersonenbereich und auf der Startseite angemeldeter Kinder «Klassenarena LIVE» an. Der separate Testmodus simuliert 5, 10, 15, 22 oder 30 Kinder. Diese Runden laufen im Browser ohne Einträge in die Klassendatenbank. Simulation und Live-Runden haben getrennte Sammlungen. Keine automatische Zusammenführung in den Hauptzweig.

### Bereits spielbar

* Die Lehrperson wählt Gruppe, Themen, Niveau, Zeit, Ziel und Boni. Die Klassenlobby nimmt bereite Profile auf. Die Lehrperson startet, pausiert, gibt 30 Sekunden dazu oder bricht ab. Die Projektion öffnet sich in einem eigenen Fenster auf demselben Gerät. Sie erhält keine Profilübersicht. Das Gerät der Lehrperson muss verbunden bleiben.
* Das geheime Bild enthüllt 50 bis 300 Kacheln. Drei Illustrationen und ein lokales Bild sind verfügbar. Ein eigenes Bild bleibt im Arbeitsspeicher der Lehrperson und muss nach Neuladen erneut ausgewählt werden.
* Der Bergmodus bietet sechs Gipfel mit gemeinsamem Weg. Sieben Gegner verwenden beim Bosskampf eine gemeinsame Figur mit Varianten.
* Beim Rennen gibt es Klasse gegen eine oder zwei Lehrpersonen, ein gemeinsames LP-Team, ein direktes LP-Duell und zwei Klassenteams. Die zweite Lehrperson erhält einen temporären Gastlink. Das Spiel vergleicht Durchschnittspunkte.
* Der Fussballmodus spielt gegen den Computer mit vier Angriffsphasen. Die Abwehr hängt vom gemeinsamen Fortschritt ab.
* Das Ei enthält eine von 100 dreisprachigen Tierkarten. Die Sammlung schaltet die Tiere in beiden Wörtertrainern frei. Zuerst werden noch fehlende Karten vergeben.
* Die öffentliche Auswertung zeigt das Gesamtergebnis. Die private Tabelle zeigt die Ergebnisse bereiter Profile und deren letzte Fehler bis zum Schliessen der Runde. Der bestehende Aktivitätstracker meldet Übungszeit auf Schülergeräten an das Wochenziel.

### Prüfergebnisse

Neun Tests mit `node --test tests/live.test.mjs` bestanden. Die Simulation wurde lokal in Chromium für alle sechs Spielwelten bis zum Ende durchgespielt. Die Steuerung und die Schüleransicht wurden in Desktop- und Mobilbreiten geprüft. Ein weiterer lokaler Browsertest mit eigenständigen Sitzungen für Lehrperson, Kind und Gast prüfte die Live-Einladung, das Aufdecken einer Tierkarte, beide Wörtertrainer, das Öffnen des Einzeltrainings, das Rennen, Pause, Neuladen und Abbrechen. Das Projektionsfenster erhielt weder den Login noch die private Tabelle. Keine Prüfung auf echten Schulgeräten oder in der produktiven Cloudflare-Umgebung.

### Weiterarbeit vor dem Einsatz

1. Als Nächstes die Ergebnisübernahme in die bisherigen Mathe- und Sprachstatistiken ergänzen. Die Arena zeigt ihre eigenen Ergebnisse bereits an. Die korrekte Anrechnung der Wochenzeiten unter Fokuswechsel, Pausen, Netzunterbrüchen und kurzen Antworten separat nachmessen. Eine Runde nie doppelt verbuchen.
2. Die Gastverbindung, das Abmelden auf mehreren Geräten, die Rückkehr nach Ablauf einer Sitzung, die Netzwerkbelastung und die Rollen nochmals in einer isolierten Vorschau mit einer eigenen Datenbank prüfen. Auf der Zielplattform den neuen Durable-Object-Eintrag und die Migration prüfen. Bestehende Daten und Zugangsschlüssel unangetastet lassen.
3. Weitere Bilder und Gipfelvarianten, zusätzliche Bossanimationen, Geisterfahrten, Rennstrecken, Ausgleichsfaktoren, Fussballteams, Turnier und Penaltys ergänzen. Zufallsauswahl erfolgt bisher beim Öffnen der Lobby.
4. Tierkarten um geprüfte Pluralformen, Aussprache, Bilder, Sachinformationen, Kategorien, Quiz und Wortauswahl erweitern. Noch keine Aufnahmen für die neu hinzugefügten Tiere. Anschliessend Joker, vergleichbare Rekorde und zusätzliche Abzeichen ergänzen.
5. Vor Freigabe vollständige Regressionstests der bisherigen Funktionen auf einem getrennten System sowie Tests mit Schul-iPads und Beamer durchführen.
