# Italiano Attivo

Persönliche Italienisch-Lern-App: Konversation mit Claude als Tutor, Vokabel-Karteikarten und Grammatikübungen. Läuft als Web-App, die du dir wie eine echte App auf den Homescreen legen kannst.

## Was du brauchst

- Einen kostenlosen [GitHub](https://github.com)-Account
- Einen kostenlosen [Vercel](https://vercel.com)-Account (Login einfach mit GitHub)
- Einen Anthropic API-Key von [console.anthropic.com](https://console.anthropic.com) (unter "API Keys" → "Create Key"). Achtung: Nutzung kostet nach Verbrauch (bei normaler Nutzung als einzelner Nutzer sehr gering, ein paar Cent bis Euro/Monat).

## 1. Projekt auf GitHub bringen

1. Erstelle auf github.com ein neues, leeres Repository, z.B. `italiano-attivo`.
2. Lade in diesem Ordner ein Terminal, dann:
   ```bash
   cd italiano-attivo   # dieser Projektordner
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/DEIN-USERNAME/italiano-attivo.git
   git push -u origin main
   ```

## 2. Auf Vercel deployen

1. Auf [vercel.com](https://vercel.com) einloggen (mit GitHub).
2. "Add New… → Project" → das eben erstellte GitHub-Repo auswählen → "Import".
3. Framework Preset: **Other** (keine Build-Config nötig, es ist eine statische Seite + eine API-Funktion).
4. Unter **Environment Variables** hinzufügen:
   - Name: `ANTHROPIC_API_KEY`
   - Value: dein API-Key von console.anthropic.com
5. "Deploy" klicken. Nach ca. 1 Minute bekommst du eine URL wie `https://italiano-attivo.vercel.app`.

Der API-Key bleibt dabei nur auf dem Server (Vercel) gespeichert und ist im Browser nie sichtbar – auch wenn jemand den Link kennt, kommt er nicht an deinen Key.

## 3. Auf dem Handy installieren

1. Öffne die Vercel-URL auf deinem iPhone/Android im Browser (Safari bzw. Chrome).
2. **iPhone (Safari):** Teilen-Button → "Zum Home-Bildschirm".
   **Android (Chrome):** Menü (⋮) → "Zum Startbildschirm hinzufügen" / "App installieren".
3. Die App erscheint als Icon auf deinem Homescreen und öffnet sich im Vollbild wie eine normale App.

## Änderungen später vornehmen

- Inhalte anpassen: `data/vocab.json` und `data/grammar.json` sind einfache JSON-Dateien, die du direkt bearbeiten kannst.
- Nach jeder Änderung: `git add . && git commit -m "update" && git push` – Vercel deployed automatisch neu.
- Für laufende Weiterentwicklung (neue Features, Bugfixes) eignet sich **Claude Code** gut, weil es direkt in diesem Repo arbeiten, Git-Commits machen und lokal testen kann. Notwendig ist es aber nicht – kleinere Anpassungen (z.B. neue Vokabeln) kannst du auch einfach direkt in GitHub im Browser editieren.

## Projektstruktur

```
index.html        Haupt-HTML (Struktur der App)
style.css         Styling (mobil-optimiert)
app.js            Logik: Tabs, Konversation, Karteikarten, Grammatik
manifest.json     PWA-Konfiguration (Name, Icon, Homescreen-Verhalten)
sw.js             Service Worker (Offline-Caching für Vokabeln/Grammatik)
icon-192.png / icon-512.png   App-Icons
data/vocab.json   Vokabel-Inhalte nach Kategorie
data/grammar.json Grammatikübungen nach Kategorie
api/chat.js        Serverless Function: hält den API-Key sicher server-seitig
                    und spricht mit Claude als italienischer Konversationspartner
```
