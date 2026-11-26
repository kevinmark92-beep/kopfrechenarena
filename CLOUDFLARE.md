# Kopfrechenarena auf Cloudflare

Die Online-Version mit Klassenlogins läuft unter einer Cloudflare-Adresse. Dein bestehendes GitHub Pages dient als spontane Übung ohne Klassenkonto. GitHub liefert den Programmcode für beide Versionen.

## 1. Datenbank

Die vorhandene D1-Datenbank ist bereits in `wrangler.toml` eingetragen. Fahre mit dem Upload fort.

## 2. Code hochladen

Entpacke das ZIP und lade dessen Inhalte in deinem GitHub-Repository in die oberste Ebene. Die Dateiliste soll so aussehen:

- `index.html`
- `wrangler.toml`
- `cloudflare/worker.mjs`

Der bestehende Server aus der früheren Version kann dort liegen bleiben. Der Cloudflare-Dienst verwendet automatisch `cloudflare/worker.mjs`.

## 3. Mit GitHub verbinden

1. Öffne bei Cloudflare **Workers & Pages → Create application** und wähle die Option zum Importieren eines GitHub-Repositorys.
2. Wähle dein Projekt `kopfrechenarena` und den Branch `main`.
3. Wähle den Namen `kopfrechenarena`. Lass **Root directory** in der Repository-Wurzel und **Build command** leer. Als **Deploy command** verwende `npx wrangler deploy`.
4. Klicke auf **Deploy**. Cloudflare zeigt dir danach die `workers.dev`-Adresse.

## 4. Passwort und PIN-Schlüssel hinterlegen

Öffne auf deinem Mac **Terminal** und führe `openssl rand -hex 32` zweimal aus. Die beiden Ausgaben müssen unterschiedlich sein. Lege im Cloudflare-Worker unter **Settings → Variables and Secrets** zwei Einträge vom Typ **Secret** an:

| Name | Wert |
|---|---|
| `ARENA_TEACHER_PASSWORD` | Erste Zeichenfolge. Kopiere sie in deinen Passwortmanager und verwende sie in der Arena als Lehrpersonenpasswort. |
| `ARENA_PIN_KEY` | Zweite Zeichenfolge. Bewahre diesen Schlüssel dauerhaft auf. Er wird für die gespeicherten PINs benötigt. |

Die beiden Werte gehören ausschliesslich in die Cloudflare-Secrets und in deine eigene sichere Ablage. Speichere die Einstellungen und veröffentliche sie.

## 5. Mit einem Testkind prüfen

1. Öffne die Cloudflare-Adresse und melde dich unter **Lehrperson** mit deinem Passwort an.
2. Erstelle ein Testprofil mit einem vierstelligen PIN.
3. Wähle **Klassenlink kopieren**, öffne ihn in einem privaten Browserfenster und melde dich dort mit dem Testprofil an.
4. Beende eine Runde und klicke im Lehrpersonendashboard auf **Daten aktualisieren**. Dort sollte das Ergebnis erscheinen.
5. Erstelle danach die Klassenprofile und drucke die Loginkarten. Kinder verwenden den Klassenlink und ihren persönlichen PIN.

## Spätere Änderungen

Für Aufgaben oder Design ersetzt du `index.html` im GitHub-Hauptordner. Cloudflare übernimmt die Änderungen von `main`. Die Kinder verwenden weiterhin denselben Klassenlink. Die Datenbank bleibt bestehen. Die App blendet Runden, Zusatzfortschritte und Aufträge nach 14 Tagen aus. Ein stündlicher Cloudflare-Trigger entfernt abgelaufene Einträge aus der aktiven Datenbank.
