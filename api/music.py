"""GET /api/music
?q=Titel+von+Interpret          -> gesuchter Song, Ausweichversionen und Radio-Warteschlange
?mode=search&q=...              -> Songs, Künstler, Playlists
?mode=home&q=...&artists=A|B    -> Künstler und Playlists für die Startseite
?mode=artist&id=...             -> Künstlerprofil
?mode=playlist&id=...           -> Playlist oder Album
?mode=radio&id=...              -> ähnliche Songs zu einem Titel (Autoplay)
?mode=song&id=...               -> Metadaten & Album-ID zu einem Song
"""
import json
import os
import re
import unicodedata
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler
from urllib.parse import parse_qs, urlparse
from urllib.request import Request, urlopen

from ytmusicapi import YTMusic

_YT_CLIENT = None


def client():
    global _YT_CLIENT
    if _YT_CLIENT is None:
        _YT_CLIENT = YTMusic(language="de", location="DE")
    return _YT_CLIENT


def _clean_text(s):
    return str(s or "").replace("\u200b", "").strip()


def _upgrade_cover(url, size=1080, preserve_ratio=False):
    if not url:
        return ""
    if re.search(r"(?:googleusercontent|ggpht)\.com", url, re.I):
        if preserve_ratio:
            def _repl(m):
                nw, nh = int(m.group(1)), int(m.group(2))
                if not nw or not nh:
                    return f"=w{size}-h{size}"
                tw = max(size, nw)
                th = round((tw * nh) / nw)
                return f"=w{tw}-h{th}"

            return re.sub(r"=w(\d+)-h(\d+)([^?#]*)", _repl, url)
        url = re.sub(r"=w\d+-h\d+[^?#]*", f"=w{size}-h{size}", url)
        url = re.sub(r"=s\d+[^?#]*", f"=w{size}-h{size}", url)
    return url


def _best_cover(thumbs, size=1080, preserve_ratio=False):
    if not thumbs:
        return ""
    valid = [t for t in thumbs if isinstance(t, dict) and t.get("url")]
    if not valid:
        return ""
    valid.sort(key=lambda t: (t.get("width") or 0) * (t.get("height") or 0), reverse=True)
    return _upgrade_cover(valid[0]["url"], size=size, preserve_ratio=preserve_ratio)


def _unique_by_id(items):
    seen = set()
    out = []
    for item in items:
        if item and item.get("id") and item["id"] not in seen:
            seen.add(item["id"])
            out.append(item)
    return out


def track(item, fallback_cover="", fallback_album_id="", fallback_album=""):
    if not isinstance(item, dict):
        return None
    vid = item.get("videoId")
    if not vid:
        return None
    thumbs = item.get("thumbnails") or item.get("thumbnail") or []
    cover = _best_cover(thumbs, 1080) or fallback_cover or f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg"
    artists = ", ".join(
        _clean_text(a["name"]) for a in (item.get("artists") or []) if isinstance(a, dict) and _clean_text(a.get("name"))
    )
    if not artists and isinstance(item.get("artist"), dict):
        artists = _clean_text(item["artist"].get("name"))
    album_obj = item.get("album")
    album_id = (album_obj.get("id") or album_obj.get("albumId") or "") if isinstance(album_obj, dict) else ""
    album_id = album_id or fallback_album_id or ""
    album_name = (_clean_text(album_obj.get("name")) if isinstance(album_obj, dict) else "") or _clean_text(fallback_album)
    res = {"id": vid, "title": _clean_text(item.get("title") or item.get("name")), "artist": artists, "cover": cover}
    if album_id:
        res["albumId"] = album_id
    if album_name:
        res["album"] = album_name
    return res


def _artist_card(a):
    aid = a.get("browseId") or a.get("artistId")
    name = _clean_text(a.get("artist") or a.get("name") or a.get("title"))
    if not aid or not name:
        return None
    return {
        "id": aid,
        "name": name,
        "cover": _best_cover(a.get("thumbnails"), 720),
        "subtitle": "Künstler",
    }


def _playlist_card(p):
    pid = p.get("browseId") or p.get("playlistId")
    title = _clean_text(p.get("title") or p.get("name"))
    if not pid or not title:
        return None
    extra = ""
    if isinstance(p.get("author"), str):
        extra = p["author"]
    elif isinstance(p.get("author"), list) and p["author"]:
        extra = p["author"][0].get("name", "")
    elif isinstance(p.get("artist"), dict):
        extra = p["artist"].get("name", "")
    return {
        "id": pid,
        "title": title,
        "cover": _best_cover(p.get("thumbnails"), 544),
        "subtitle": f"Playlist · {extra}" if extra else "Playlist",
    }


def _album_card(a, kind="Album"):
    aid = a.get("browseId") or a.get("albumId") or a.get("playlistId")
    title = _clean_text(a.get("title") or a.get("name"))
    if not aid or not title:
        return None
    year = a.get("year")
    subtitle = f"{kind} · {year}" if year else kind
    return {
        "id": aid,
        "title": title,
        "cover": _best_cover(a.get("thumbnails"), 544),
        "subtitle": subtitle,
    }


def _safe(fn, fallback):
    try:
        return fn()
    except Exception:
        return fallback


def radio(vid):
    r = client().get_watch_playlist(videoId=vid, radio=True, limit=25)
    tracks = _unique_by_id([track(t) for t in (r.get("tracks") or [])])
    tracks = [t for t in tracks if t["id"] != vid][:25]
    return {"tracks": tracks} if tracks else None


def find(q):
    yt = client()
    with ThreadPoolExecutor(max_workers=2) as pool:
        f_songs = pool.submit(_safe, lambda: yt.search(q, filter="songs", limit=5), [])
        f_videos = pool.submit(_safe, lambda: yt.search(q, filter="videos", limit=5), [])
        songs = _unique_by_id([track(x) for x in (f_songs.result() or [])])
        videos = _unique_by_id([track(x) for x in (f_videos.result() or [])])
    found = songs or videos
    if not found:
        return None
    first = found[0]
    watch = _safe(lambda: yt.get_watch_playlist(videoId=first["id"], radio=True, limit=25), {})
    queue = _unique_by_id([track(x) for x in (watch.get("tracks") or [])])
    queue = [t for t in queue if t["id"] != first["id"]][:25]
    alternatives = [t for t in _unique_by_id(videos[:3] + songs[1:3]) if t["id"] != first["id"]]
    return {"track": first, "alternatives": alternatives, "queue": queue}


_SYNONYM_MAP = [
    ("weihnacht", "christmas"),
    ("christkind", "christmas"),
    ("advent", "christmas"),
    ("nikolaus", "christmas"),
    ("christmas", "weihnachten"),
    ("xmas", "weihnachten"),
    ("ostern", "easter"),
    ("silvester", "new year"),
    ("neujahr", "new year"),
    ("geburtstag", "birthday"),
    ("hochzeit", "wedding"),
    ("liebe", "love songs"),
    ("verliebt", "love songs"),
    ("herzschmerz", "heartbreak"),
    ("liebeskummer", "heartbreak sad"),
    ("traurig", "sad songs"),
    ("glucklich", "happy hits"),
    ("frohlich", "happy hits"),
    ("gute laune", "feel good hits"),
    ("sommer", "summer hits"),
    ("winter", "winter"),
    ("herbst", "autumn chill"),
    ("fruhling", "spring"),
    ("regen", "rain chill"),
    ("nacht", "night drive"),
    ("abend", "evening chill"),
    ("morgen", "morning"),
    ("schlaf", "sleep"),
    ("einschlaf", "sleep"),
    ("ruhig", "chill lofi"),
    ("entspann", "chill"),
    ("chillen", "chill lofi"),
    ("lernen", "study lofi"),
    ("konzentr", "focus"),
    ("fokus", "focus"),
    ("sport", "workout"),
    ("training", "workout"),
    ("pumpen", "gym workout"),
    ("fitness", "workout"),
    ("joggen", "running workout"),
    ("laufen", "running"),
    ("tanz", "dance hits"),
    ("feiern", "party hits"),
    ("auto", "driving music"),
    ("autofahr", "road trip"),
    ("wut", "angry rage"),
    ("aggressiv", "rage phonk"),
    ("kinder", "kinderlieder"),
]


def _norm_q(s):
    s = str(s or "").replace("\u200b", "").replace("ß", "ss").replace("ẞ", "ss")
    s = unicodedata.normalize("NFD", s)
    return "".join(ch for ch in s if unicodedata.category(ch) != "Mn").lower().strip()


def _expand_query(q):
    qn = _norm_q(q)
    if not qn:
        return ""
    for key, target in _SYNONYM_MAP:
        if key in qn and target not in qn:
            expanded = re.sub(re.escape(key) + r"[a-z0-9]*", target, qn, count=1)
            return re.sub(r"\s+", " ", expanded).strip()
    return ""


def _interleave(primary, extra, limit):
    seen = set()
    out = []
    p_head = primary[:6]
    p_tail = primary[6:]
    for x in p_head:
        if x and x.get("id") and x["id"] not in seen:
            seen.add(x["id"])
            out.append(x)
    i = j = 0
    while len(out) < limit and (i < len(p_tail) or j < len(extra)):
        if i < len(p_tail):
            x = p_tail[i]
            i += 1
            if x and x.get("id") and x["id"] not in seen:
                seen.add(x["id"])
                out.append(x)
        if len(out) < limit and j < len(extra):
            x = extra[j]
            j += 1
            if x and x.get("id") and x["id"] not in seen:
                seen.add(x["id"])
                out.append(x)
    return out[:limit]


def search_all(q):
    yt = client()
    alt_q = _expand_query(q)
    workers = 7 if alt_q else 4
    with ThreadPoolExecutor(max_workers=workers) as pool:
        f_top = pool.submit(_safe, lambda: yt.search(q, limit=15), [])
        f_songs = pool.submit(_safe, lambda: yt.search(q, filter="songs", limit=14), [])
        f_videos = pool.submit(_safe, lambda: yt.search(q, filter="videos", limit=6), [])
        f_artists = pool.submit(_safe, lambda: yt.search(q, filter="artists", limit=6), [])
        f_playlists = pool.submit(_safe, lambda: yt.search(q, filter="playlists", limit=12), [])
        if alt_q:
            f_alt_songs = pool.submit(_safe, lambda: yt.search(alt_q, filter="songs", limit=10), [])
            f_alt_artists = pool.submit(_safe, lambda: yt.search(alt_q, filter="artists", limit=4), [])
            f_alt_pl = pool.submit(_safe, lambda: yt.search(alt_q, filter="playlists", limit=8), [])

        top_raw = f_top.result() or []
        top_songs = [track(x) for x in top_raw if x.get("resultType") in ("song", "video")]
        top_artists = [_artist_card(x) for x in top_raw if x.get("resultType") == "artist"]
        top_playlists = [
            (_album_card(x, "Album") if x.get("resultType") == "album" else _playlist_card(x))
            for x in top_raw if x.get("resultType") in ("playlist", "album")
        ]

        pri_songs = _unique_by_id([track(x) for x in (f_songs.result() or [])] + top_songs + [track(x) for x in (f_videos.result() or [])])
        pri_artists = _unique_by_id([_artist_card(x) for x in (f_artists.result() or [])] + top_artists)
        pri_playlists = _unique_by_id([_playlist_card(x) for x in (f_playlists.result() or [])] + top_playlists)

        if alt_q:
            alt_songs = _unique_by_id([track(x) for x in (f_alt_songs.result() or [])])
            alt_artists = _unique_by_id([_artist_card(x) for x in (f_alt_artists.result() or [])])
            alt_playlists = _unique_by_id([_playlist_card(x) for x in (f_alt_pl.result() or [])])
            songs = _interleave(pri_songs, alt_songs, 16)
            artists = _interleave(pri_artists, alt_artists, 8)
            playlists = _interleave(pri_playlists, alt_playlists, 14)
        else:
            songs = pri_songs[:16]
            artists = pri_artists[:8]
            playlists = pri_playlists[:14]

    return {"tracks": songs, "artists": artists, "playlists": playlists}


def home(q, artist_names):
    yt = client()
    with ThreadPoolExecutor(max_workers=min(8, max(2, len(artist_names) + 1))) as pool:
        f_pl = pool.submit(_safe, lambda: yt.search(q, filter="playlists", limit=10), [])
        f_ar = [pool.submit(_safe, lambda name=n: yt.search(name, filter="artists", limit=1), []) for n in artist_names]
        playlists = _unique_by_id([_playlist_card(x) for x in (f_pl.result() or [])])[:10]
        artists = _unique_by_id([_artist_card(hits[0]) if hits else None for hits in (f.result() for f in f_ar)])
    return {"artists": artists, "playlists": playlists}


def _ytm_post(endpoint, body, timeout=5):
    req = Request(
        f"https://music.youtube.com/youtubei/v1/{endpoint}",
        data=json.dumps({
            "context": {"client": {"clientName": "WEB_REMIX", "clientVersion": "1.20240101.01.00", "hl": "de", "gl": "DE"}},
            **body,
        }).encode("utf-8"),
        headers={"Content-Type": "application/json", "User-Agent": "Mozilla/5.0"},
        method="POST",
    )
    with urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _runs_text(obj):
    if not isinstance(obj, dict):
        return ""
    runs = obj.get("runs")
    if not isinstance(runs, list):
        return ""
    return "".join(r.get("text", "") for r in runs if isinstance(r, dict)).strip()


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


def _fetch_artist_meta(aid):
    try:
        j = _ytm_post("browse", {"browseId": aid}, timeout=3.5)
        h = (j.get("header") or {}).get("musicImmersiveHeaderRenderer") or {}
        sub_btn = ((h.get("subscriptionButton") or {}).get("subscribeButtonRenderer")) or {}
        subs = _runs_text(sub_btn.get("subscriberCountText")) or _runs_text(sub_btn.get("longSubscriberCountText"))
        monthly = _runs_text(h.get("monthlyListenerCount"))
        desc = _runs_text(h.get("description"))
        if not desc:
            shelf = _find_first(j, "musicDescriptionShelfRenderer") or {}
            desc = _runs_text(shelf.get("description"))
        return {"subscribers": subs, "monthlyListeners": monthly, "description": desc}
    except Exception:
        return {"subscribers": "", "monthlyListeners": "", "description": ""}


def artist(aid):
    yt = client()
    with ThreadPoolExecutor(max_workers=2) as pool:
        f_a = pool.submit(yt.get_artist, aid)
        f_m = pool.submit(_fetch_artist_meta, aid)
        a = f_a.result()
        meta = f_m.result()

    songs_sec = a.get("songs") or {}
    raw_tracks = songs_sec.get("results") or []
    browse_songs = songs_sec.get("browseId")
    if browse_songs and len(raw_tracks) < 10:
        more_songs = _safe(lambda: yt.get_playlist(browse_songs, limit=30).get("tracks") or [], [])
        if more_songs:
            raw_tracks = more_songs

    albums = _unique_by_id([_album_card(p, "Album") for p in ((a.get("albums") or {}).get("results") or [])])
    singles = _unique_by_id([_album_card(p, "Single") for p in ((a.get("singles") or {}).get("results") or [])])
    related = _unique_by_id([_artist_card(r) for r in ((a.get("related") or {}).get("results") or [])])
    return {
        "name": _clean_text(a.get("name")),
        "cover": _best_cover(a.get("thumbnails"), 1440, preserve_ratio=True),
        "subscribers": meta["subscribers"],
        "monthlyListeners": meta["monthlyListeners"],
        "description": meta["description"],
        "tracks": _unique_by_id([track(t) for t in raw_tracks[:30]]),
        "albums": albums + singles,
        "related": related,
    }


def playlist(pid):
    yt = client()
    if pid.startswith(("MPRE", "OLAK")):
        album_id = pid
        if pid.startswith("OLAK"):
            resolved = _safe(lambda: yt.get_album_browse_id(pid), None)
            if resolved:
                album_id = resolved
        al = _safe(lambda: yt.get_album(album_id), None)
        if al and (al.get("tracks") or al.get("title")):
            cover = _best_cover(al.get("thumbnails"), 1080)
            names = ", ".join(x.get("name", "") for x in (al.get("artists") or []) if x.get("name"))
            tracks = _unique_by_id([track(s, cover, album_id, al.get("title") or "") for s in (al.get("tracks") or [])])
            for t in tracks:
                if not t["artist"] and names:
                    t["artist"] = names
            sub = " · ".join(x for x in ["Album", names, str(al.get("year") or "")] if x)
            return {
                "title": _clean_text(al.get("title")),
                "subtitle": sub or "Album",
                "cover": cover or (tracks[0]["cover"] if tracks else ""),
                "description": _clean_text(al.get("description")),
                "tracks": tracks,
            }

    norm_id = pid[2:] if pid.startswith("VL") else pid
    pl = yt.get_playlist(norm_id, limit=100)
    cover = _best_cover(pl.get("thumbnails"), 1080)
    tracks = _unique_by_id([track(v, cover) for v in (pl.get("tracks") or [])])
    author = ""
    if isinstance(pl.get("author"), dict):
        author = pl["author"].get("name", "")
    return {
        "title": _clean_text(pl.get("title")),
        "subtitle": author or "Playlist",
        "cover": cover or (tracks[0]["cover"] if tracks else ""),
        "description": _clean_text(pl.get("description")),
        "tracks": tracks,
    }


def song(vid, q_hint=""):
    yt = client()
    title = ""
    artist_name = ""
    cover = f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg"
    album_id = ""
    album_name = ""
    try:
        j = _ytm_post("next", {"videoId": vid}, timeout=3.5)
        panel = (
            (((j.get("contents") or {}).get("singleColumnMusicWatchNextResultsRenderer") or {})
             .get("tabbedRenderer") or {})
            .get("watchNextTabbedResultsRenderer") or {}
        ).get("tabs", [{}])[0].get("tabRenderer", {}).get("content", {}).get("musicQueueRenderer", {}).get("content", {}).get("playlistPanelRenderer", {}).get("contents", [{}])[0].get("playlistPanelVideoRenderer")
        if isinstance(panel, dict):
            title = _clean_text(_runs_text(panel.get("title")))
            by_runs = ((panel.get("longBylineText") or {}).get("runs") or (panel.get("shortBylineText") or {}).get("runs") or [])
            parts = []
            sep = False
            for run in by_runs:
                txt = _clean_text(run.get("text"))
                if not txt:
                    continue
                if "•" in txt:
                    sep = True
                    continue
                nav = ((run.get("navigationEndpoint") or {}).get("browseEndpoint")) or {}
                bid = nav.get("browseId") or ""
                pt = ((nav.get("browseEndpointContextSupportedConfigs") or {}).get("browseEndpointContextMusicConfig") or {}).get("pageType") or ""
                if bid.startswith(("MPRE", "OLAK")) or pt == "MUSIC_PAGE_TYPE_ALBUM":
                    if not album_id and bid:
                        album_id = bid
                    if not album_name:
                        album_name = txt
                elif not sep and not re.match(r"^[&,·]+$", txt):
                    parts.append(txt)
            artist_name = ", ".join(parts)
            if not album_id:
                m = re.search(r"MPRE[A-Za-z0-9_-]+", json.dumps(panel))
                if m:
                    album_id = m.group(0)
            thumbs = (panel.get("thumbnail") or {}).get("thumbnails")
            c = _best_cover(thumbs, 1080)
            if c:
                cover = c
    except Exception:
        pass

    sq = q_hint or " ".join(x for x in [title, artist_name] if x)
    if (not album_id or not album_name) and sq:
        hits = _safe(lambda: yt.search(sq, filter="songs", limit=3), [])
        pick = next((s for s in hits if s.get("videoId") == vid), hits[0] if hits else None)
        if pick:
            t_pick = track(pick)
            if t_pick:
                if not title:
                    title = t_pick["title"]
                if not artist_name:
                    artist_name = t_pick["artist"]
                if not album_id and t_pick.get("albumId"):
                    album_id = t_pick["albumId"]
                if not album_name and t_pick.get("album"):
                    album_name = t_pick["album"]
                if "ytimg.com" in cover and t_pick.get("cover"):
                    cover = t_pick["cover"]

    if not title and not album_id:
        return None
    tr = {"id": vid, "title": title or "Song", "artist": artist_name, "cover": cover}
    if album_id:
        tr["albumId"] = album_id
    if album_name:
        tr["album"] = album_name
    res = {"track": tr, "albumId": album_id}
    if album_name:
        res["album"] = album_name
    return res


def _translate_google_chunk(text, target):
    from urllib.parse import quote
    url = f"https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl={quote(target)}&dt=t&q={quote(text)}"
    req = Request(url, headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"})
    with urlopen(req, timeout=8) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    segs = data[0] if isinstance(data, list) and data else []
    joined = "".join(str(seg[0] or "") for seg in segs if isinstance(seg, list) and seg)
    lang = data[2] if isinstance(data, list) and len(data) > 2 and isinstance(data[2], str) else ""
    return joined, lang


def _handle_translate_lines(raw_lines, raw_target):
    target = str(raw_target or "de").strip()
    if not re.match(r"^[a-z]{2}(?:-[A-Za-z]{2,4})?$", target):
        target = "de"
    if not isinstance(raw_lines, list):
        return {"lines": [], "detectedLang": ""}
    lines = [re.sub(r"\r?\n", " ", str(x or "")).strip()[:300] for x in raw_lines[:220]]
    if not lines:
        return {"lines": [], "detectedLang": ""}

    out = [""] * len(lines)
    non_empty = [i for i, line in enumerate(lines) if line]
    if not non_empty:
        return {"lines": lines, "detectedLang": ""}

    chunks = []
    cur_chunk = []
    cur_chars = 0
    for idx in non_empty:
        ln = len(lines[idx]) + 1
        if cur_chunk and (cur_chars + ln > 1100 or len(cur_chunk) >= 28):
            chunks.append(cur_chunk)
            cur_chunk = []
            cur_chars = 0
        cur_chunk.append(idx)
        cur_chars += ln
    if cur_chunk:
        chunks.append(cur_chunk)

    detected_lang = ""
    for idxs in chunks:
        batch = "\n".join(lines[i] for i in idxs)
        text, lang = _translate_google_chunk(batch, target)
        if not detected_lang and lang:
            detected_lang = lang
        parts = [s.strip() for s in re.split(r"\r?\n", text)]
        if len(parts) == len(idxs):
            for j, idx in enumerate(idxs):
                out[idx] = parts[j] or lines[idx]
        else:
            for idx in idxs:
                try:
                    t_one, l_one = _translate_google_chunk(lines[idx], target)
                    if not detected_lang and l_one:
                        detected_lang = l_one
                    out[idx] = t_one.strip() or lines[idx]
                except Exception:
                    out[idx] = lines[idx]
    return {"lines": out, "detectedLang": detected_lang}


class handler(BaseHTTPRequestHandler):
    def _send(self, status, payload, no_store=False):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        if no_store:
            self.send_header("Cache-Control", "no-store")
        elif status == 200:
            self.send_header("Cache-Control", "public, s-maxage=3600, max-age=300")
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        qs = parse_qs(urlparse(self.path).query)
        mode = (qs.get("mode", [""])[0] or "").strip()
        if mode != "translate":
            return self._send(400, {"error": "Ungültiger Modus."}, no_store=True)
        try:
            length = min(65536, max(0, int(self.headers.get("Content-Length") or 0)))
            raw = self.rfile.read(length) if length > 0 else b"{}"
            body = json.loads(raw.decode("utf-8"))
            if not isinstance(body, dict):
                body = {}
            res = _handle_translate_lines(body.get("lines"), body.get("target"))
            if not res["lines"]:
                return self._send(400, {"error": "Keine Songtextzeilen übergeben."}, no_store=True)
            return self._send(200, res, no_store=True)
        except Exception:
            return self._send(502, {"error": "Übersetzung gerade nicht erreichbar."}, no_store=True)

    def do_GET(self):
        qs = parse_qs(urlparse(self.path).query)
        get = lambda k, m=200: (qs.get(k, [""])[0] or "").strip()[:m]
        mode = get("mode")
        q = get("q")
        pid = get("id")

        if mode in ("artist", "playlist", "radio", "song"):
            if not re.match(r"^[A-Za-z0-9_-]+$", pid):
                return self._send(400, {"error": "Ungültige ID."})
        elif not q:
            return self._send(400, {"error": "Kein Suchbegriff."})

        try:
            if mode == "search":
                result = search_all(q)
            elif mode == "home":
                artists = [n.strip() for n in get("artists", 600).split("|") if n.strip()][:8]
                result = home(q, artists)
            elif mode == "artist":
                result = artist(pid)
            elif mode == "playlist":
                result = playlist(pid)
            elif mode == "radio":
                result = radio(pid)
            elif mode == "song":
                result = song(pid, q)
            else:
                result = find(q)

            empty = not result or (mode == "home" and all(not v for v in result.values()))
            if empty:
                return self._send(404, {"error": f"Nichts gefunden zu „{q}“." if q else "Nichts gefunden."})
            return self._send(200, result)
        except Exception:
            return self._send(502, {"error": "Musiksuche gerade nicht erreichbar."})
