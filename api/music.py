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

from urllib.request import Request, urlopen

from ytmusicapi import YTMusic


def _upgrade_cover(url, size=544):
    if not url:
        return ""
    url = re.sub(r"=w\d+-h\d+[^?#]*", f"=w{size}-h{size}", url)
    url = re.sub(r"=s\d+[^?#]*", f"=w{size}-h{size}", url)
    return url


def track(item):
    """Vereinheitlicht Such- ('thumbnails') und Warteschlangen-Einträge ('thumbnail')."""
    if not isinstance(item, dict):
        return None
    vid = item.get("videoId")
    if not vid:
        return None
    thumbs = item.get("thumbnails") or item.get("thumbnail") or []
    last_thumb = thumbs[-1] if thumbs and isinstance(thumbs[-1], dict) else {}
    cover = last_thumb.get("url") or f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg"
    cover = _upgrade_cover(cover, 544)
    artists = ", ".join(
        a["name"] for a in item.get("artists") or [] if isinstance(a, dict) and a.get("name")
    )
    album_obj = item.get("album")
    album_id = album_obj.get("id") if isinstance(album_obj, dict) else ""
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
    if not isinstance(item, dict):
        return ""
    thumbs = item.get("thumbnails") or []
    if not thumbs:
        return ""
    last = thumbs[-1] if isinstance(thumbs[-1], dict) else {}
    return _upgrade_cover(last.get("url") or "", size)


def safe(fn, default):
    """Fällt ein Teil aus, bleibt der Rest der Seite trotzdem stehen."""
    try:
        return fn()
    except Exception as e:
        print("music part failed:", repr(e))
        return default


def tracks_of(items):
    return [t for t in (track(i) for i in items or [] if isinstance(i, dict) and i.get("isAvailable", True)) if t]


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


def _runs_text(obj):
    if not isinstance(obj, dict):
        return ""
    return "".join(r.get("text", "") for r in (obj.get("runs") or []) if isinstance(r, dict)).strip()


def _browse_ytm(browse_id):
    payload = json.dumps({
        "context": {
            "client": {
                "clientName": "WEB_REMIX",
                "clientVersion": "1.20240101.01.00",
                "hl": "de",
                "gl": "DE",
            }
        },
        "browseId": browse_id,
    }).encode("utf-8")
    req = Request(
        "https://music.youtube.com/youtubei/v1/browse",
        data=payload,
        headers={
            "Content-Type": "application/json",
            "User-Agent": "Mozilla/5.0",
        },
        method="POST",
    )
    with urlopen(req, timeout=8) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _find_first(obj, key):
    stack = [obj]
    while stack:
        cur = stack.pop()
        if isinstance(cur, dict):
            if key in cur:
                return cur[key]
            for v in cur.values():
                if isinstance(v, (dict, list)):
                    stack.append(v)
        elif isinstance(cur, list):
            for v in cur:
                if isinstance(v, (dict, list)):
                    stack.append(v)
    return None


def _album_from_browse(pid):
    if pid.startswith("OLAK"):
        pl_data = _browse_ytm(f"VL{pid}")
        m = re.search(r"MPRE[A-Za-z0-9_-]+", json.dumps(pl_data))
        if m:
            pid = m.group(0)
    data = _browse_ytm(pid)
    hdr = _find_first(data, "musicResponsiveHeaderRenderer") or _find_first(data, "musicDetailHeaderRenderer") or {}
    title = _runs_text(hdr.get("title"))

    thumb_obj = hdr.get("thumbnail") or {}
    thumbs = (
        ((thumb_obj.get("musicThumbnailRenderer") or {}).get("thumbnail") or {}).get("thumbnails")
        or ((thumb_obj.get("croppedSquareThumbnailRenderer") or {}).get("thumbnail") or {}).get("thumbnails")
        or []
    )
    cover = best_cover({"thumbnails": thumbs}, 544)

    sub_parts = [
        r.get("text", "").strip()
        for r in ((hdr.get("subtitle") or {}).get("runs") or [])
        if isinstance(r, dict) and r.get("text", "").strip() and "•" not in r.get("text", "")
    ]
    kind = sub_parts[0] if sub_parts else "Album"
    year = next((p for p in sub_parts[1:] if re.fullmatch(r"\d{4}", p)), "")

    strap_runs = (hdr.get("straplineTextOne") or {}).get("runs") or []
    album_artists = [
        r.get("text", "").strip()
        for r in strap_runs
        if isinstance(r, dict)
        and r.get("text", "").strip()
        and not re.fullmatch(r"[&,·•]+", r.get("text", "").strip())
    ]
    artist_str = ", ".join(album_artists)
    if not artist_str:
        # Fallback für älteres musicDetailHeaderRenderer-Layout
        for r in ((hdr.get("subtitle") or {}).get("runs") or []):
            if not isinstance(r, dict):
                continue
            bid = ((r.get("navigationEndpoint") or {}).get("browseEndpoint") or {}).get("browseId") or ""
            if bid.startswith("UC") and r.get("text", "").strip():
                artist_str = r["text"].strip()
                break

    subtitle = " · ".join(x for x in [kind, artist_str, year] if x)
    desc_obj = hdr.get("description") or {}
    description = _runs_text(desc_obj) or _runs_text((desc_obj.get("musicDescriptionShelfRenderer") or {}).get("description"))

    shelf = (
        _find_first(data.get("contents", {}), "musicShelfRenderer")
        or _find_first(data.get("contents", {}), "musicPlaylistShelfRenderer")
        or {}
    )
    tracks = []
    seen_ids = set()
    for entry in shelf.get("contents") or []:
        if not isinstance(entry, dict):
            continue
        item = entry.get("musicResponsiveListItemRenderer")
        if not isinstance(item, dict):
            continue
        vid = (item.get("playlistItemData") or {}).get("videoId") or ""
        if not vid:
            watch_ep = _find_first(item, "watchEndpoint") or {}
            vid = watch_ep.get("videoId") or ""
        if not vid or vid in seen_ids:
            continue
        seen_ids.add(vid)

        flex = item.get("flexColumns") or []
        t_title = ""
        if len(flex) > 0 and isinstance(flex[0], dict):
            t_title = _runs_text((flex[0].get("musicResponsiveListItemFlexColumnRenderer") or {}).get("text"))

        t_artists = []
        if len(flex) > 1 and isinstance(flex[1], dict):
            runs1 = ((flex[1].get("musicResponsiveListItemFlexColumnRenderer") or {}).get("text") or {}).get("runs") or []
            for r in runs1:
                if not isinstance(r, dict):
                    continue
                txt = r.get("text", "").strip()
                if not txt or re.fullmatch(r"[&,·•]+", txt):
                    continue
                if re.search(r"\b(Wiedergaben|plays|views)\b", txt, re.I):
                    continue
                t_artists.append(txt)
        t_artist = ", ".join(t_artists) or artist_str

        item_thumbs = (
            (((item.get("thumbnail") or {}).get("musicThumbnailRenderer") or {}).get("thumbnail") or {}).get("thumbnails")
            or []
        )
        t_cover = best_cover({"thumbnails": item_thumbs}, 544) or cover or f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg"
        tracks.append({
            "id": vid,
            "title": t_title or "Song",
            "artist": t_artist,
            "cover": t_cover,
            "albumId": pid,
        })

    if not title and not tracks:
        return None
    return {
        "title": title,
        "subtitle": subtitle or "Album",
        "cover": cover or (tracks[0]["cover"] if tracks else ""),
        "description": description,
        "tracks": tracks,
    }


def playlist(pid):
    yt = client()
    if pid.startswith("OLAK"):
        pid = safe(lambda: yt.get_album_browse_id(pid), None) or pid
    if pid.startswith("MPRE") or pid.startswith("OLAK"):
        d = safe(lambda: yt.get_album(pid), None) if pid.startswith("MPRE") else None
        if isinstance(d, dict) and d.get("tracks"):
            cover = best_cover(d)
            tracks = tracks_of(d.get("tracks"))
            raw_items = [i for i in d.get("tracks") or [] if isinstance(i, dict) and i.get("videoId") and i.get("isAvailable", True)]
            names = ", ".join(
                x["name"] for x in d.get("artists") or [] if isinstance(x, dict) and x.get("name")
            )
            for t, raw in zip(tracks, raw_items):
                if cover and not raw.get("thumbnails"):  # Album-Titel haben oft kein eigenes Cover
                    t["cover"] = cover
                if not t.get("artist") and names:
                    t["artist"] = names
                t.setdefault("albumId", pid)
            subtitle = " · ".join(x for x in [d.get("type") or "Album", names, str(d.get("year") or "")] if x)
            return {
                "title": d.get("title") or "",
                "subtitle": subtitle,
                "cover": cover,
                "description": d.get("description") or "",
                "tracks": tracks,
            }
        return _album_from_browse(pid)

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
