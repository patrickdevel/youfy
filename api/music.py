"""GET /api/music
?q=Titel+von+Interpret          -> gesuchter Song, Ausweichversionen und Radio-Warteschlange
?mode=search&q=...              -> Songs, Künstler, Playlists
?mode=home&q=...&artists=A|B    -> Künstler und Playlists für die Startseite
?mode=artist&id=...             -> Künstlerprofil
?mode=playlist&id=...           -> Playlist oder Album
?mode=radio&id=...              -> ähnliche Songs zu einem Titel (Autoplay)
"""
import json
import re
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler
from urllib.parse import parse_qs, urlparse

from ytmusicapi import YTMusic


def track(item):
    """Vereinheitlicht Such- ('thumbnails') und Warteschlangen-Einträge ('thumbnail')."""
    vid = item.get("videoId")
    if not vid:
        return None
    thumbs = item.get("thumbnails") or item.get("thumbnail") or []
    cover = thumbs[-1]["url"] if thumbs else f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg"
    cover = re.sub(r"=w\d+-h\d+", "=w544-h544", cover)
    artists = ", ".join(a["name"] for a in item.get("artists") or [] if a.get("name"))
    album_id = (item.get("album") or {}).get("id") or ""
    res = {"id": vid, "title": item.get("title") or "", "artist": artists, "cover": cover}
    if album_id:
        res["albumId"] = album_id
    return res


def radio(vid):
    r = client().get_watch_playlist(videoId=vid, radio=True, limit=25)
    tracks = [t for t in map(track, r.get("tracks") or []) if t and t["id"] != vid]
    return {"tracks": tracks} if tracks else None


def find(q):
    yt = YTMusic(language="de", location="DE")
    songs = [t for t in map(track, yt.search(q, filter="songs", limit=5)) if t]
    videos = []
    try:  # Ausweichversionen, falls der Song nicht eingebettet werden darf
        videos = [t for t in map(track, yt.search(q, filter="videos", limit=5)) if t]
    except Exception:
        pass
    found = songs or videos
    if not found:
        return None
    first = found[0]
    queue = []
    try:
        radio = yt.get_watch_playlist(videoId=first["id"], radio=True, limit=25)
        queue = [t for t in map(track, radio.get("tracks") or []) if t and t["id"] != first["id"]]
    except Exception:
        pass  # ohne Warteschlange spielt nur der gewünschte Song
    alternatives = [t for t in videos[:3] + songs[1:3] if t["id"] != first["id"]]
    return {"track": first, "alternatives": alternatives, "queue": queue}


def client():
    return YTMusic(language="de", location="DE")


def best_cover(item, size=544):
    thumbs = item.get("thumbnails") or []
    if not thumbs:
        return ""
    return re.sub(r"=w\d+-h\d+", f"=w{size}-h{size}", thumbs[-1]["url"])


def safe(fn, default):
    """Fällt ein Teil aus, bleibt der Rest der Seite trotzdem stehen."""
    try:
        return fn()
    except Exception as e:
        print("music part failed:", repr(e))
        return default


def tracks_of(items):
    return [t for t in (track(i) for i in items or [] if i.get("isAvailable", True)) if t]


def artist_card(a):
    name = a.get("artist") or a.get("title") or ""
    if not a.get("browseId") or not name:
        return None
    return {"id": a["browseId"], "name": name, "cover": best_cover(a), "subtitle": "Künstler"}


def list_card(p, kind="Playlist"):
    pid = p.get("browseId") or p.get("playlistId")
    if not pid or not p.get("title"):
        return None
    extra = p.get("year") if kind != "Playlist" else p.get("author")
    subtitle = " · ".join([kind, str(extra)]) if extra else kind
    return {"id": pid, "title": p["title"], "cover": best_cover(p), "subtitle": subtitle}


def cards(items, make):
    seen, out = set(), []
    for c in map(make, items or []):
        if c and c["id"] not in seen:
            seen.add(c["id"])
            out.append(c)
    return out


def search_part(q, kind, limit):
    return safe(lambda: client().search(q, filter=kind, limit=limit)[:limit], [])


def search_all(q):
    kinds = [("songs", 12), ("artists", 6), ("featured_playlists", 6), ("community_playlists", 6)]
    with ThreadPoolExecutor(4) as pool:
        songs, artists, featured, community = pool.map(lambda k: search_part(q, *k), kinds)
    return {"tracks": tracks_of(songs), "artists": cards(artists, artist_card),
            "playlists": cards(featured + community, list_card)[:10]}


def home(q, names):
    with ThreadPoolExecutor(8) as pool:
        featured = pool.submit(search_part, q, "featured_playlists", 8)
        community = pool.submit(search_part, q, "community_playlists", 8)
        hits = list(pool.map(lambda n: search_part(n, "artists", 1), names))
    return {"artists": cards([h[0] for h in hits if h], artist_card),
            "playlists": cards(featured.result() + community.result(), list_card)[:10]}


def artist(aid):
    yt = client()
    a = yt.get_artist(aid)
    songs = a.get("songs") or {}
    items = songs.get("results") or []
    if songs.get("browseId"):  # längere Songliste, falls vorhanden
        items = safe(lambda: yt.get_playlist(songs["browseId"], limit=30)["tracks"][:30], items)
    albums = cards((a.get("albums") or {}).get("results"), lambda p: list_card(p, "Album"))
    singles = cards((a.get("singles") or {}).get("results"), lambda p: list_card(p, "Single"))
    return {"name": a.get("name") or "", "cover": best_cover(a, 720),
            "subscribers": a.get("subscribers") or "", "description": a.get("description") or "",
            "tracks": tracks_of(items), "albums": albums + singles,
            "related": cards((a.get("related") or {}).get("results"), artist_card)}


def playlist(pid):
    yt = client()
    if pid.startswith("OLAK"):
        pid = safe(lambda: yt.get_album_browse_id(pid), None) or pid
    if pid.startswith("MPRE"):
        d = yt.get_album(pid)
        cover = best_cover(d)
        tracks = tracks_of(d.get("tracks"))
        for t, raw in zip(tracks, [i for i in d.get("tracks") or [] if i.get("videoId") and i.get("isAvailable", True)]):
            if cover and not raw.get("thumbnails"):  # Album-Titel haben oft kein eigenes Cover
                t["cover"] = cover
            t.setdefault("albumId", pid)
        names = ", ".join(x["name"] for x in d.get("artists") or [] if x.get("name"))
        subtitle = " · ".join(x for x in [d.get("type") or "Album", names, str(d.get("year") or "")] if x)
    else:
        d = yt.get_playlist(pid, limit=100)
        cover = best_cover(d)
        tracks = tracks_of(d.get("tracks"))
        subtitle = (d.get("author") or {}).get("name") or "Playlist"
    return {"title": d.get("title") or "", "subtitle": subtitle, "cover": cover,
            "description": d.get("description") or "", "tracks": tracks}


def song_info(vid, q_hint=""):
    yt = client()
    r = safe(lambda: yt.get_watch_playlist(videoId=vid, limit=3), {}) or {}
    first = (r.get("tracks") or [{}])[0]
    t = track(first) if first.get("videoId") else None
    album_id = (t or {}).get("albumId") or ""
    if not album_id and ((t and t.get("title")) or q_hint):
        q = q_hint or f"{t['title']} {t.get('artist', '')}".strip()
        hits = tracks_of(safe(lambda: yt.search(q, filter="songs", limit=3), []))
        pick = next((x for x in hits if x["id"] == vid), hits[0] if hits else None)
        if pick:
            album_id = pick.get("albumId") or ""
            if not t:
                t = pick
    if not t:
        t = {"id": vid, "title": q_hint or "Song", "artist": "", "cover": f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg"}
    if album_id:
        t["albumId"] = album_id
    return {"track": t, "albumId": album_id}


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        params = parse_qs(urlparse(self.path).query)
        get = lambda k, n=200: params.get(k, [""])[0].strip()[:n]
        mode, q, pid = get("mode"), get("q"), get("id")
        if mode in ("artist", "playlist", "radio", "song"):
            if not re.fullmatch(r"[A-Za-z0-9_-]+", pid):
                return self.reply(400, {"error": "Ungültige ID."})
        elif not q:
            return self.reply(400, {"error": "Kein Suchbegriff."})
        try:
            if mode == "search":
                result = search_all(q)
            elif mode == "home":
                result = home(q, [n for n in get("artists", 600).split("|") if n.strip()][:8])
            elif mode == "artist":
                result = artist(pid)
            elif mode == "playlist":
                result = playlist(pid)
            elif mode == "radio":
                result = radio(pid)
            elif mode == "song":
                result = song_info(pid, q)
            else:
                result = find(q)
        except Exception as e:
            print("music request failed:", mode, repr(e))
            return self.reply(502, {"error": "Musiksuche gerade nicht erreichbar."})
        if not result or (mode in ("search", "home") and not any(result.values())):
            return self.reply(404, {"error": f"Nichts gefunden zu „{q}“." if q else "Nichts gefunden."})
        self.reply(200, result)

    def reply(self, status, data):
        body = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        if status == 200:
            self.send_header("Cache-Control", "s-maxage=3600")
        self.end_headers()
        self.wfile.write(body)
