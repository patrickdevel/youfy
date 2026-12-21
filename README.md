# Youfy

Musik-Web-App: `index.html` (Oberfläche) + `api/music.py` (Suche über ytmusicapi, ohne API-Key).
Wiedergabe über den offiziellen YouTube-Player.

## Online stellen
1. Alle Dateien in ein neues GitHub-Repository hochladen (Ordner `api` mitnehmen).
2. Bei Vercel „Add New → Project“, Repository wählen, ohne Build-Einstellungen deployen.
3. Auf dem Handy in Chrome öffnen → Menü → „Zum Startbildschirm hinzufügen“.

Lokal per Doppelklick geht die Suche nicht, weil `/api/music` nur auf dem Server läuft.
Mediathek, Verlauf und eigene Playlists liegen im localStorage des Browsers.
