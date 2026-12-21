import express, { type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YTMusic, {
  type AlbumDetailed,
  type ArtistDetailed,
  type PlaylistDetailed,
  type SongDetailed,
  type ThumbnailFull,
  type VideoDetailed,
} from 'ytmusic-api';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

let ytClientPromise: Promise<YTMusic> | null = null;

function getClient(): Promise<YTMusic> {
  if (!ytClientPromise) {
    ytClientPromise = (async () => {
      const yt = new YTMusic();
      await yt.initialize({
        GL: 'DE',
        HL: 'de',
        cookies: process.env.YT_COOKIES || undefined,
        cache: { ttl: 10 * 60 * 1000, size: 200 },
        retry: { retries: 2, delay: 400 },
      });
      return yt;
    })().catch((err) => {
      ytClientPromise = null;
      throw err;
    });
  }
  return ytClientPromise;
}

async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    console.warn('music part failed:', err instanceof Error ? err.message : err);
    return fallback;
  }
}

function bestCover(thumbnails: ThumbnailFull[] | undefined, size = 544): string {
  if (!thumbnails || thumbnails.length === 0) return '';
  const url = thumbnails[thumbnails.length - 1]?.url || '';
  return url.replace(/=w\d+-h\d+/, `=w${size}-h${size}`);
}

interface TrackItem {
  id: string;
  title: string;
  artist: string;
  cover: string;
}

interface CardItem {
  id: string;
  name?: string;
  title?: string;
  cover: string;
  subtitle: string;
}

interface RawTrack {
  videoId?: string;
  name?: string;
  artist?: { name?: string | null } | null;
  artists?: { name?: string | null }[];
  thumbnails?: ThumbnailFull[];
}

function toTrack(
  item: RawTrack | null | undefined,
  fallbackCover = ''
): TrackItem | null {
  const vid = item?.videoId;
  if (!vid) return null;
  const cover =
    bestCover(item.thumbnails, 544) ||
    fallbackCover ||
    `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`;
  const artistsList = Array.isArray(item.artists)
    ? item.artists.map((a) => a?.name).filter((n): n is string => Boolean(n))
    : [];
  const artist = artistsList.join(', ') || item.artist?.name || '';
  return {
    id: vid,
    title: item.name || '',
    artist,
    cover,
  };
}

function uniqueById<T extends { id: string }>(items: (T | null)[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    if (item && item.id && !seen.has(item.id)) {
      seen.add(item.id);
      out.push(item);
    }
  }
  return out;
}

function toArtistCard(a: ArtistDetailed): CardItem | null {
  if (!a?.artistId || !a?.name) return null;
  return {
    id: a.artistId,
    name: a.name,
    cover: bestCover(a.thumbnails, 544),
    subtitle: 'Künstler',
  };
}

function toPlaylistCard(p: PlaylistDetailed): CardItem | null {
  if (!p?.playlistId || !p?.name) return null;
  const extra = p.artist?.name;
  return {
    id: p.playlistId,
    title: p.name,
    cover: bestCover(p.thumbnails, 544),
    subtitle: extra ? `Playlist · ${extra}` : 'Playlist',
  };
}

function toAlbumCard(p: AlbumDetailed, kind = 'Album'): CardItem | null {
  const id = p?.albumId || p?.playlistId;
  if (!id || !p?.name) return null;
  const subtitle = p.year ? `${kind} · ${p.year}` : kind;
  return {
    id,
    title: p.name,
    cover: bestCover(p.thumbnails, 544),
    subtitle,
  };
}

async function handleRadio(vid: string) {
  const yt = await getClient();
  const upNext = await yt.getUpNexts(vid);
  const tracks = uniqueById(upNext.map((t) => toTrack(t))).filter((t) => t.id !== vid).slice(0, 25);
  return tracks.length ? { tracks } : null;
}

async function handleFind(q: string) {
  const yt = await getClient();
  const [songsRaw, videosRaw] = await Promise.all([
    safe(() => yt.searchSongs(q, { limit: 5 }), []),
    safe(() => yt.searchVideos(q, { limit: 5 }), []),
  ]);
  const songs = uniqueById(songsRaw.map((s) => toTrack(s)));
  const videos = uniqueById(videosRaw.map((v) => toTrack(v)));
  const found = songs.length ? songs : videos;
  if (!found.length) return null;

  const first = found[0];
  const radioRaw = await safe(() => yt.getUpNexts(first.id), []);
  const queue = uniqueById(radioRaw.map((t) => toTrack(t)))
    .filter((t) => t.id !== first.id)
    .slice(0, 25);
  const alternatives = uniqueById([...videos.slice(0, 3), ...songs.slice(1, 3)]).filter(
    (t) => t.id !== first.id
  );
  return { track: first, alternatives, queue };
}

async function handleSearchAll(q: string) {
  const yt = await getClient();
  const [songsRaw, artistsRaw, playlistsRaw] = await Promise.all([
    safe(() => yt.searchSongs(q, { limit: 12 }), []),
    safe(() => yt.searchArtists(q, { limit: 6 }), []),
    safe(() => yt.searchPlaylists(q, { limit: 10 }), []),
  ]);
  return {
    tracks: uniqueById(songsRaw.map((s) => toTrack(s))).slice(0, 12),
    artists: uniqueById(artistsRaw.map(toArtistCard)).slice(0, 6),
    playlists: uniqueById(playlistsRaw.map(toPlaylistCard)).slice(0, 10),
  };
}

async function handleHome(q: string, artistNames: string[]) {
  const yt = await getClient();
  const [playlistsRaw, ...artistHits] = await Promise.all([
    safe(() => yt.searchPlaylists(q, { limit: 10 }), []),
    ...artistNames.map((name) => safe(() => yt.searchArtists(name, { limit: 1 }), [])),
  ]);
  const artists = uniqueById(
    artistHits.map((hits) => (hits[0] ? toArtistCard(hits[0]) : null))
  );
  const playlists = uniqueById(playlistsRaw.map(toPlaylistCard)).slice(0, 10);
  return { artists, playlists };
}

async function handleArtist(aid: string) {
  const yt = await getClient();
  const [a, allSongs] = await Promise.all([
    yt.getArtist(aid),
    safe(() => yt.getArtistSongs(aid), [] as SongDetailed[]),
  ]);
  const rawTracks = allSongs.length ? allSongs.slice(0, 30) : a.topSongs || [];
  const albums = uniqueById((a.topAlbums || []).map((p) => toAlbumCard(p, 'Album')));
  const singles = uniqueById((a.topSingles || []).map((p) => toAlbumCard(p, 'Single')));
  return {
    name: a.name || '',
    cover: bestCover(a.thumbnails, 720),
    subscribers: '',
    description: '',
    tracks: uniqueById(rawTracks.map((t) => toTrack(t))),
    albums: [...albums, ...singles],
    related: uniqueById((a.similarArtists || []).map(toArtistCard)),
  };
}

async function handlePlaylist(pid: string) {
  const yt = await getClient();
  if (pid.startsWith('MPRE') || pid.startsWith('OLAK')) {
    const album = await yt.getAlbum(pid);
    const cover = bestCover(album.thumbnails, 544);
    const tracks = uniqueById((album.songs || []).map((s) => toTrack(s, cover)));
    const names = (album.artists || []).map((x) => x.name).filter(Boolean).join(', ');
    const subtitle = ['Album', names, album.year ? String(album.year) : ''].filter(Boolean).join(' · ');
    return {
      title: album.name || '',
      subtitle,
      cover,
      description: '',
      tracks,
    };
  }

  const normalizedId = pid.startsWith('VL') ? pid.slice(2) : pid;
  const [pl, videos] = await Promise.all([
    yt.getPlaylist(normalizedId),
    yt.getPlaylistVideos(normalizedId),
  ]);
  const cover = bestCover(pl.thumbnails, 544);
  const tracks = uniqueById(videos.map((v) => toTrack(v, cover)));
  return {
    title: pl.name || '',
    subtitle: pl.artist?.name || 'Playlist',
    cover,
    description: '',
    tracks,
  };
}

const app = express();
app.disable('x-powered-by');

app.get('/api/music', async (req: Request, res: Response) => {
  const get = (key: string, maxLen = 200) => {
    const val = req.query[key];
    return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
  };

  const mode = get('mode');
  const q = get('q');
  const pid = get('id');

  if (mode === 'artist' || mode === 'playlist' || mode === 'radio') {
    if (!/^[A-Za-z0-9_-]+$/.test(pid)) {
      res.status(400).json({ error: 'Ungültige ID.' });
      return;
    }
  } else if (!q) {
    res.status(400).json({ error: 'Kein Suchbegriff.' });
    return;
  }

  try {
    let result: unknown = null;
    if (mode === 'search') {
      result = await handleSearchAll(q);
    } else if (mode === 'home') {
      const artists = get('artists', 600)
        .split('|')
        .map((n) => n.trim())
        .filter(Boolean)
        .slice(0, 8);
      result = await handleHome(q, artists);
    } else if (mode === 'artist') {
      result = await handleArtist(pid);
    } else if (mode === 'playlist') {
      result = await handlePlaylist(pid);
    } else if (mode === 'radio') {
      result = await handleRadio(pid);
    } else {
      result = await handleFind(q);
    }

    const empty =
      !result ||
      ((mode === 'search' || mode === 'home') &&
        Object.values(result as Record<string, unknown[]>).every((v) => !v?.length));

    if (empty) {
      res.status(404).json({ error: q ? `Nichts gefunden zu „${q}“.` : 'Nichts gefunden.' });
      return;
    }

    res.setHeader('Cache-Control', 'public, s-maxage=3600, max-age=300');
    res.json(result);
  } catch (err) {
    console.error('music request failed:', mode, err);
    res.status(502).json({ error: 'Musiksuche gerade nicht erreichbar.' });
  }
});

// Optional direct audio proxy if YT_COOKIES are configured on the server
app.get('/api/stream', async (req: Request, res: Response) => {
  const id = typeof req.query.id === 'string' ? req.query.id.trim() : '';
  if (!/^[A-Za-z0-9_-]{6,20}$/.test(id) || !process.env.YT_COOKIES) {
    res.status(404).json({ error: 'Direct audio stream not configured.' });
    return;
  }
  try {
    const yt = await getClient();
    const song = await yt.getSong(id);
    const audioFormat = (song.adaptiveFormats || [])
      .filter((f: { mimeType?: string; url?: string }) => f?.mimeType?.startsWith('audio/') && f?.url)
      .sort((a: { bitrate?: number }, b: { bitrate?: number }) => (b.bitrate || 0) - (a.bitrate || 0))[0];
    if (!audioFormat?.url) {
      res.status(404).json({ error: 'No audio format available.' });
      return;
    }
    const headers: Record<string, string> = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    };
    if (req.headers.range) headers.Range = req.headers.range;
    const upstream = await fetch(audioFormat.url, { headers });
    if (!upstream.ok || !upstream.body) {
      res.status(502).end();
      return;
    }
    res.status(upstream.status);
    const ct = upstream.headers.get('content-type');
    const cl = upstream.headers.get('content-length');
    const cr = upstream.headers.get('content-range');
    if (ct) res.setHeader('Content-Type', ct);
    if (cl) res.setHeader('Content-Length', cl);
    if (cr) res.setHeader('Content-Range', cr);
    res.setHeader('Accept-Ranges', 'bytes');
    const reader = upstream.body.getReader();
    const pump = async () => {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(value);
      }
      res.end();
    };
    req.on('close', () => reader.cancel().catch(() => {}));
    await pump();
  } catch (err) {
    console.warn('stream failed:', err);
    if (!res.headersSent) res.status(502).json({ error: 'Stream unavailable.' });
  }
});

// Serve only public frontend assets (never server.ts, package.json, .env, etc.)
const PUBLIC_FILES: Record<string, string> = {
  '/': 'index.html',
  '/index.html': 'index.html',
  '/icon.svg': 'icon.svg',
  '/icon-192.png': 'icon-192.png',
  '/icon-512.png': 'icon-512.png',
  '/manifest.webmanifest': 'manifest.webmanifest',
};

app.get(Object.keys(PUBLIC_FILES), (req: Request, res: Response) => {
  const rel = PUBLIC_FILES[req.path];
  if (!rel) {
    res.status(404).end();
    return;
  }
  res.sendFile(path.join(__dirname, rel));
});

app.use((_req: Request, res: Response) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Youfy server listening on http://${HOST}:${PORT}`);
});
