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

const cleanText = (s?: string | null) => String(s || '').replace(/\u200b/g, '').trim();

function bestCover(thumbnails: ThumbnailFull[] | undefined, size = 1080, preserveRatio = false): string {
  if (!thumbnails || thumbnails.length === 0) return '';
  const sorted = [...thumbnails].sort(
    (a, b) => (b.width || 0) * (b.height || 0) - (a.width || 0) * (a.height || 0)
  );
  const url = sorted[0]?.url || thumbnails[thumbnails.length - 1]?.url || '';
  if (!url) return '';
  if (/(?:googleusercontent|ggpht)\.com/i.test(url)) {
    if (preserveRatio) {
      return url.replace(/=w(\d+)-h(\d+)([^?#]*)/, (_, w: string, h: string) => {
        const nw = Number(w), nh = Number(h);
        if (!nw || !nh) return `=w${size}-h${size}`;
        const tw = Math.max(size, nw);
        const th = Math.round((tw * nh) / nw);
        return `=w${tw}-h${th}`;
      });
    }
    if (/=w\d+-h\d+/.test(url)) return url.replace(/=w\d+-h\d+[^?#]*/, `=w${size}-h${size}`);
    if (/=s\d+/.test(url)) return url.replace(/=s\d+[^?#]*/, `=w${size}-h${size}`);
  }
  return url;
}

interface TrackItem {
  id: string;
  title: string;
  artist: string;
  cover: string;
  artistId?: string;
  albumId?: string;
  album?: string;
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
  artist?: { artistId?: string | null; name?: string | null } | null;
  artists?: { artistId?: string | null; name?: string | null }[];
  album?: { albumId?: string | null; name?: string | null } | null;
  thumbnails?: ThumbnailFull[];
}

function toTrack(
  item: RawTrack | null | undefined,
  fallbackCover = '',
  fallbackAlbumId = '',
  fallbackAlbum = ''
): TrackItem | null {
  const vid = item?.videoId;
  if (!vid) return null;
  const cover =
    bestCover(item.thumbnails, 1080) ||
    fallbackCover ||
    `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`;
  const artistsList = Array.isArray(item.artists)
    ? item.artists.map((a) => cleanText(a?.name)).filter(Boolean)
    : [];
  const artist = artistsList.join(', ') || cleanText(item.artist?.name);
  const firstArtistId = Array.isArray(item.artists)
    ? item.artists.find((a) => a?.artistId)?.artistId || ''
    : '';
  const artistId = firstArtistId || item?.artist?.artistId || '';
  const albumId = item?.album?.albumId || fallbackAlbumId || '';
  const album = cleanText(item?.album?.name) || cleanText(fallbackAlbum);
  return {
    id: vid,
    title: cleanText(item.name),
    artist,
    cover,
    ...(artistId ? { artistId } : {}),
    ...(albumId ? { albumId } : {}),
    ...(album ? { album } : {}),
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
    name: cleanText(a.name),
    cover: bestCover(a.thumbnails, 720),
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

const SYNONYM_MAP: [string, string][] = [
  ['weihnacht', 'christmas'],
  ['christkind', 'christmas'],
  ['advent', 'christmas'],
  ['nikolaus', 'christmas'],
  ['christmas', 'weihnachten'],
  ['xmas', 'weihnachten'],
  ['ostern', 'easter'],
  ['silvester', 'new year'],
  ['neujahr', 'new year'],
  ['geburtstag', 'birthday'],
  ['hochzeit', 'wedding'],
  ['liebe', 'love songs'],
  ['verliebt', 'love songs'],
  ['herzschmerz', 'heartbreak'],
  ['liebeskummer', 'heartbreak sad'],
  ['traurig', 'sad songs'],
  ['glucklich', 'happy hits'],
  ['frohlich', 'happy hits'],
  ['gute laune', 'feel good hits'],
  ['sommer', 'summer hits'],
  ['winter', 'winter'],
  ['herbst', 'autumn chill'],
  ['fruhling', 'spring'],
  ['regen', 'rain chill'],
  ['nacht', 'night drive'],
  ['abend', 'evening chill'],
  ['morgen', 'morning'],
  ['schlaf', 'sleep'],
  ['einschlaf', 'sleep'],
  ['ruhig', 'chill lofi'],
  ['entspann', 'chill'],
  ['chillen', 'chill lofi'],
  ['lernen', 'study lofi'],
  ['konzentr', 'focus'],
  ['fokus', 'focus'],
  ['sport', 'workout'],
  ['training', 'workout'],
  ['pumpen', 'gym workout'],
  ['fitness', 'workout'],
  ['joggen', 'running workout'],
  ['laufen', 'running'],
  ['tanz', 'dance hits'],
  ['feiern', 'party hits'],
  ['auto', 'driving music'],
  ['autofahr', 'road trip'],
  ['wut', 'angry rage'],
  ['aggressiv', 'rage phonk'],
  ['kinder', 'kinderlieder'],
];

function normQ(s: string): string {
  return String(s || '')
    .replace(/\u200b/g, '')
    .replace(/[ßẞ]/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function expandSearchQuery(q: string): string {
  const qn = normQ(q);
  if (!qn) return '';
  for (const [key, target] of SYNONYM_MAP) {
    if (qn.includes(key) && !qn.includes(target)) {
      const esc = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return qn.replace(new RegExp(`${esc}[a-z0-9]*`), target).replace(/\s+/g, ' ').trim();
    }
  }
  return '';
}

function interleaveUnique<T extends { id: string }>(primary: T[], extra: T[], limit: number): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const x of primary.slice(0, 6)) {
    if (x?.id && !seen.has(x.id)) {
      seen.add(x.id);
      out.push(x);
    }
  }
  const tail = primary.slice(6);
  let i = 0;
  let j = 0;
  while (out.length < limit && (i < tail.length || j < extra.length)) {
    if (i < tail.length) {
      const x = tail[i++];
      if (x?.id && !seen.has(x.id)) {
        seen.add(x.id);
        out.push(x);
      }
    }
    if (out.length < limit && j < extra.length) {
      const x = extra[j++];
      if (x?.id && !seen.has(x.id)) {
        seen.add(x.id);
        out.push(x);
      }
    }
  }
  return out.slice(0, limit);
}

const PROFILES_SEARCH_PARAMS = 'EgWKAQJYAWoQEAMQBBAJEAoQBRAREBAQFQ%3D%3D';

type YtInternal = {
  constructRequest?: (
    endpoint: string,
    body?: Record<string, unknown>,
    query?: Record<string, string>
  ) => Promise<Record<string, unknown>>;
};

async function ytPost(
  yt: YTMusic,
  endpoint: string,
  body: Record<string, unknown>
): Promise<Record<string, unknown> | null> {
  const cr = (yt as unknown as YtInternal).constructRequest;
  if (typeof cr === 'function') {
    try {
      const res = await cr.call(yt, endpoint, body);
      if (res && typeof res === 'object') return res;
    } catch {
      // fall through to direct fetch
    }
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 5000);
  try {
    const r = await fetch(`https://music.youtube.com/youtubei/v1/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
      signal: ctrl.signal,
      body: JSON.stringify({
        context: { client: { clientName: 'WEB_REMIX', clientVersion: '1.20240101.01.00', hl: 'de', gl: 'DE' } },
        ...body,
      }),
    });
    if (!r.ok) return null;
    return (await r.json()) as Record<string, unknown>;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function findAllByKey(obj: unknown, key: string): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  if (!obj || typeof obj !== 'object') return out;
  const stack: unknown[] = [obj];
  while (stack.length) {
    const cur = stack.pop();
    if (!cur || typeof cur !== 'object') continue;
    if (Array.isArray(cur)) {
      for (let i = cur.length - 1; i >= 0; i--) {
        if (cur[i] && typeof cur[i] === 'object') stack.push(cur[i]);
      }
      continue;
    }
    const rec = cur as Record<string, unknown>;
    if (key in rec && rec[key] && typeof rec[key] === 'object') {
      out.push(rec[key] as Record<string, unknown>);
    }
    const vals = Object.values(rec);
    for (let i = vals.length - 1; i >= 0; i--) {
      if (vals[i] && typeof vals[i] === 'object') stack.push(vals[i]);
    }
  }
  return out;
}

function extractNavBrowse(nav: unknown): { browseId: string; params: string; pageType: string } {
  const ep = (nav as { browseEndpoint?: Record<string, unknown> } | undefined)?.browseEndpoint;
  if (!ep || typeof ep !== 'object') return { browseId: '', params: '', pageType: '' };
  const browseId = typeof ep.browseId === 'string' ? ep.browseId : '';
  const params = typeof ep.params === 'string' ? ep.params : '';
  const pageType =
    ((ep.browseEndpointContextSupportedConfigs as {
      browseEndpointContextMusicConfig?: { pageType?: string };
    } | undefined)?.browseEndpointContextMusicConfig?.pageType) || '';
  return { browseId, params, pageType };
}

function extractThumbs(obj: unknown): ThumbnailFull[] {
  if (!obj || typeof obj !== 'object') return [];
  const rec = obj as {
    foregroundThumbnail?: { musicThumbnailRenderer?: { thumbnail?: { thumbnails?: ThumbnailFull[] } } };
    thumbnail?: {
      musicThumbnailRenderer?: { thumbnail?: { thumbnails?: ThumbnailFull[] } };
      croppedSquareThumbnailRenderer?: { thumbnail?: { thumbnails?: ThumbnailFull[] } };
      thumbnails?: ThumbnailFull[];
    };
    musicThumbnailRenderer?: { thumbnail?: { thumbnails?: ThumbnailFull[] } };
    avatar?: { thumbnails?: ThumbnailFull[] };
  };
  return (
    rec.foregroundThumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails ||
    rec.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails ||
    rec.thumbnail?.croppedSquareThumbnailRenderer?.thumbnail?.thumbnails ||
    rec.musicThumbnailRenderer?.thumbnail?.thumbnails ||
    rec.thumbnail?.thumbnails ||
    rec.avatar?.thumbnails ||
    []
  );
}

function extractProfilesFromSearch(data: unknown, allowAllUc = false): CardItem[] {
  if (!data || typeof data !== 'object') return [];
  const out: CardItem[] = [];
  const seen = new Set<string>();

  const pushProfile = (id: string, name: string, thumbs: ThumbnailFull[], isCommunity: boolean) => {
    if (!id || !id.startsWith('UC') || !name || seen.has(id)) return;
    seen.add(id);
    out.push({
      id,
      name,
      cover: bestCover(thumbs, 720),
      subtitle: isCommunity ? 'Community-Profil' : 'Künstler',
    });
  };

  for (const card of findAllByKey(data, 'musicCardShelfRenderer')) {
    const titleRuns = ((card.title as { runs?: { text?: string; navigationEndpoint?: unknown }[] } | undefined)?.runs) || [];
    const nav = titleRuns[0]?.navigationEndpoint || (card.onTap as unknown);
    const { browseId, pageType } = extractNavBrowse(nav);
    if (pageType === 'MUSIC_PAGE_TYPE_USER_CHANNEL' || (allowAllUc && browseId.startsWith('UC'))) {
      pushProfile(browseId, cleanText(runsText(card.title)), extractThumbs(card), pageType === 'MUSIC_PAGE_TYPE_USER_CHANNEL');
    }
  }

  for (const row of findAllByKey(data, 'musicResponsiveListItemRenderer')) {
    const flex = (row.flexColumns as {
      musicResponsiveListItemFlexColumnRenderer?: {
        text?: { runs?: { text?: string; navigationEndpoint?: unknown }[] };
      };
    }[] | undefined) || [];
    const titleObj = flex[0]?.musicResponsiveListItemFlexColumnRenderer?.text;
    const titleRun = titleObj?.runs?.[0];
    const nav = titleRun?.navigationEndpoint || row.navigationEndpoint;
    const { browseId, pageType } = extractNavBrowse(nav);
    if (
      pageType === 'MUSIC_PAGE_TYPE_USER_CHANNEL' ||
      (allowAllUc && browseId.startsWith('UC') && pageType !== 'MUSIC_PAGE_TYPE_ALBUM' && pageType !== 'MUSIC_PAGE_TYPE_PLAYLIST')
    ) {
      pushProfile(browseId, cleanText(runsText(titleObj)), extractThumbs(row), pageType !== 'MUSIC_PAGE_TYPE_ARTIST');
    }
  }
  return out;
}

function mergeArtistsAndProfiles(q: string, artists: CardItem[], profiles: CardItem[]): CardItem[] {
  const qn = normQ(q);
  const artistExact = artists.some((a) => normQ(a.name || '') === qn);
  if (artistExact || !profiles.length) return uniqueById([...artists, ...profiles]);
  const exactProfiles = profiles.filter((p) => normQ(p.name || '') === qn);
  if (!exactProfiles.length) return uniqueById([...artists, ...profiles]);
  return uniqueById([...exactProfiles, ...artists, ...profiles]);
}

async function handleSearchAll(q: string) {
  const yt = await getClient();
  const altQ = expandSearchQuery(q);
  const [
    topRaw,
    topSearchJson,
    profilesJson,
    songsRaw,
    videosRaw,
    artistsRaw,
    playlistsRaw,
    altSongsRaw,
    altArtistsRaw,
    altPlaylistsRaw,
  ] = await Promise.all([
    safe(() => yt.search(q), []),
    safe(() => ytPost(yt, 'search', { query: q, params: null }), null),
    safe(() => ytPost(yt, 'search', { query: q, params: PROFILES_SEARCH_PARAMS }), null),
    safe(() => yt.searchSongs(q, { limit: 14 }), []),
    safe(() => yt.searchVideos(q, { limit: 6 }), []),
    safe(() => yt.searchArtists(q, { limit: 6 }), []),
    safe(() => yt.searchPlaylists(q, { limit: 12 }), []),
    altQ ? safe(() => yt.searchSongs(altQ, { limit: 10 }), []) : Promise.resolve([]),
    altQ ? safe(() => yt.searchArtists(altQ, { limit: 4 }), []) : Promise.resolve([]),
    altQ ? safe(() => yt.searchPlaylists(altQ, { limit: 8 }), []) : Promise.resolve([]),
  ]);

  const topSongs: TrackItem[] = [];
  const topArtists: CardItem[] = [];
  const topPlaylists: CardItem[] = [];
  for (const item of topRaw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as unknown as RawTrack & { type?: string; artistId?: string; playlistId?: string; albumId?: string; year?: number | string };
    if (rec.type === 'SONG' || rec.type === 'VIDEO') {
      const tr = toTrack(rec);
      if (tr) topSongs.push(tr);
    } else if (rec.type === 'ARTIST') {
      const ar = toArtistCard(rec as unknown as ArtistDetailed);
      if (ar) topArtists.push(ar);
    } else if (rec.type === 'PLAYLIST') {
      const pl = toPlaylistCard(rec as unknown as PlaylistDetailed);
      if (pl) topPlaylists.push(pl);
    } else if (rec.type === 'ALBUM') {
      const al = toAlbumCard(rec as unknown as AlbumDetailed, 'Album');
      if (al) topPlaylists.push(al);
    }
  }

  const topChannelProfiles = extractProfilesFromSearch(topSearchJson, false);
  const searchedProfiles = extractProfilesFromSearch(profilesJson, true).slice(0, 4);

  const priSongs = uniqueById([
    ...songsRaw.map((s) => toTrack(s)),
    ...topSongs,
    ...videosRaw.map((v) => toTrack(v)),
  ]);
  const priArtists = mergeArtistsAndProfiles(
    q,
    uniqueById([...artistsRaw.map(toArtistCard), ...topArtists]),
    uniqueById([...topChannelProfiles, ...searchedProfiles])
  );
  const priPlaylists = uniqueById([...playlistsRaw.map(toPlaylistCard), ...topPlaylists]);

  if (!altQ) {
    return {
      tracks: priSongs.slice(0, 16),
      artists: priArtists.slice(0, 8),
      playlists: priPlaylists.slice(0, 14),
    };
  }
  const altSongs = uniqueById(altSongsRaw.map((s) => toTrack(s)));
  const altArtists = uniqueById(altArtistsRaw.map(toArtistCard));
  const altPlaylists = uniqueById(altPlaylistsRaw.map(toPlaylistCard));
  return {
    tracks: interleaveUnique(priSongs, altSongs, 16),
    artists: interleaveUnique(priArtists, altArtists, 8),
    playlists: interleaveUnique(priPlaylists, altPlaylists, 14),
  };
}

async function handleHome(q: string, artistNames: string[]) {
  const yt = await getClient();
  const [playlistsRaw, ...artistHits] = await Promise.all([
    safe(() => yt.searchPlaylists(q, { limit: 10 }), []),
    ...artistNames.map(async (name) => {
      const hits = await safe(() => yt.searchArtists(name, { limit: 1 }), [] as ArtistDetailed[]);
      if (hits[0]) return toArtistCard(hits[0]);
      const pJson = await safe(() => ytPost(yt, 'search', { query: name, params: PROFILES_SEARCH_PARAMS }), null);
      return extractProfilesFromSearch(pJson, true)[0] || null;
    }),
  ]);
  const artists = uniqueById(artistHits);
  const playlists = uniqueById(playlistsRaw.map(toPlaylistCard)).slice(0, 10);
  return { artists, playlists };
}

function findRunsText(obj: unknown, key: string): string {
  if (!obj || typeof obj !== 'object') return '';
  const stack: unknown[] = [obj];
  while (stack.length) {
    const cur = stack.pop();
    if (!cur || typeof cur !== 'object') continue;
    const rec = cur as Record<string, unknown>;
    if (key in rec && rec[key] && typeof rec[key] === 'object') {
      const desc = (rec[key] as { description?: { runs?: { text?: string }[] } }).description;
      if (Array.isArray(desc?.runs)) {
        return desc.runs.map((r) => r.text || '').join('').trim();
      }
    }
    for (const v of Object.values(rec)) {
      if (v && typeof v === 'object') stack.push(v);
    }
  }
  return '';
}

interface ParsedProfile {
  name: string;
  cover: string;
  subscribers: string;
  monthlyListeners: string;
  description: string;
  isCommunity: boolean;
  tracks: TrackItem[];
  albums: CardItem[];
  related: CardItem[];
  moreEndpoints: { browseId: string; params?: string }[];
}

function parseProfileShelves(
  root: unknown,
  aid: string,
  profileName: string,
  profileCover: string,
  tracks: TrackItem[],
  albums: CardItem[],
  related: CardItem[],
  moreEndpoints: { browseId: string; params?: string }[]
) {
  if (!root || typeof root !== 'object') return;

  const addEndpoint = (nav: unknown) => {
    const { browseId, params } = extractNavBrowse(nav);
    if (!browseId) return;
    if ((browseId === aid && params) || /^(VL|PL|MPLA)/.test(browseId)) {
      moreEndpoints.push(params ? { browseId, params } : { browseId });
    }
  };

  for (const shelf of findAllByKey(root, 'musicShelfRenderer')) {
    addEndpoint(((shelf.title as { runs?: { navigationEndpoint?: unknown }[] } | undefined)?.runs?.[0])?.navigationEndpoint);
    addEndpoint((shelf.bottomEndpoint as unknown));
  }
  for (const shelf of findAllByKey(root, 'musicCarouselShelfRenderer')) {
    const hdr = shelf.header as {
      musicCarouselShelfBasicHeaderRenderer?: {
        title?: { runs?: { navigationEndpoint?: unknown }[] };
        moreContentButton?: { buttonRenderer?: { navigationEndpoint?: unknown } };
      };
    } | undefined;
    addEndpoint(hdr?.musicCarouselShelfBasicHeaderRenderer?.moreContentButton?.buttonRenderer?.navigationEndpoint);
    addEndpoint(hdr?.musicCarouselShelfBasicHeaderRenderer?.title?.runs?.[0]?.navigationEndpoint);
  }

  for (const row of findAllByKey(root, 'musicResponsiveListItemRenderer')) {
    const vid =
      ((row.playlistItemData as { videoId?: string } | undefined)?.videoId) ||
      ((findFirstByKey(row, 'watchEndpoint') as { videoId?: string } | null)?.videoId) ||
      '';
    const flex = (row.flexColumns as {
      musicResponsiveListItemFlexColumnRenderer?: {
        text?: { runs?: { text?: string; navigationEndpoint?: unknown }[] };
      };
    }[] | undefined) || [];
    const titleObj = flex[0]?.musicResponsiveListItemFlexColumnRenderer?.text;
    const titleText = cleanText(runsText(titleObj));
    const itemThumbs = extractThumbs(row);

    if (vid) {
      const runs1 = flex[1]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs || [];
      const runs2 = flex[2]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs || [];
      const artistParts: string[] = [];
      let rowArtistId = '';
      let rowAlbumId = '';
      let rowAlbum = '';
      for (const r of [...runs1, ...runs2]) {
        const txt = cleanText(r?.text);
        if (!txt || /^[&,·•]+$/.test(txt)) continue;
        if (/^(\d{1,2}:)?\d{1,2}:\d{2}$/.test(txt) || /^\d{4}$/.test(txt)) continue;
        if (/\b(aufrufe|views|wiedergaben|plays|songs?|titel)\b/i.test(txt)) continue;
        const { browseId, pageType } = extractNavBrowse(r?.navigationEndpoint);
        if (browseId.startsWith('MPRE') || browseId.startsWith('OLAK') || pageType === 'MUSIC_PAGE_TYPE_ALBUM') {
          if (!rowAlbumId && browseId) rowAlbumId = browseId;
          if (!rowAlbum) rowAlbum = txt;
        } else if (runs1.includes(r)) {
          artistParts.push(txt);
          if (!rowArtistId && browseId.startsWith('UC')) rowArtistId = browseId;
        }
      }
      tracks.push({
        id: vid,
        title: titleText || 'Song',
        artist: artistParts.join(', ') || profileName,
        cover: bestCover(itemThumbs, 1080) || profileCover || `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
        ...(rowArtistId ? { artistId: rowArtistId } : aid.startsWith('UC') ? { artistId: aid } : {}),
        ...(rowAlbumId ? { albumId: rowAlbumId } : {}),
        ...(rowAlbum ? { album: rowAlbum } : {}),
      });
      continue;
    }

    const nav = titleObj?.runs?.[0]?.navigationEndpoint || row.navigationEndpoint;
    const { browseId, pageType } = extractNavBrowse(nav);
    if (!browseId || !titleText) continue;
    const subParts = (flex[1]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs || [])
      .map((r) => cleanText(r?.text))
      .filter((t) => t && !/^[•·]+$/.test(t));
    if (
      /^(MPRE|OLAK|VL|PL|RDCLAK)/.test(browseId) ||
      pageType === 'MUSIC_PAGE_TYPE_ALBUM' ||
      pageType === 'MUSIC_PAGE_TYPE_PLAYLIST'
    ) {
      albums.push({
        id: browseId.replace(/^VL/, ''),
        title: titleText,
        cover: bestCover(itemThumbs, 544),
        subtitle: subParts.join(' · ') || (pageType === 'MUSIC_PAGE_TYPE_ALBUM' ? 'Album' : 'Playlist'),
      });
    } else if (browseId.startsWith('UC') && browseId !== aid) {
      related.push({
        id: browseId,
        name: titleText,
        cover: bestCover(itemThumbs, 720),
        subtitle: pageType === 'MUSIC_PAGE_TYPE_USER_CHANNEL' ? 'Community-Profil' : 'Künstler',
      });
    }
  }

  for (const card of findAllByKey(root, 'musicTwoRowItemRenderer')) {
    const titleText = cleanText(runsText(card.title));
    if (!titleText) continue;
    const nav = card.navigationEndpoint as {
      watchEndpoint?: { videoId?: string };
      browseEndpoint?: unknown;
    } | undefined;
    const { browseId, pageType } = extractNavBrowse(nav);
    const watchVid = nav?.watchEndpoint?.videoId || '';
    const subParts = ((card.subtitle as { runs?: { text?: string }[] } | undefined)?.runs || [])
      .map((r) => cleanText(r?.text))
      .filter((t) => t && !/^[•·]+$/.test(t));
    const cardThumbs = extractThumbs(card);

    if (
      browseId &&
      (/^(MPRE|OLAK|VL|PL|RDCLAK)/.test(browseId) ||
        pageType === 'MUSIC_PAGE_TYPE_ALBUM' ||
        pageType === 'MUSIC_PAGE_TYPE_PLAYLIST')
    ) {
      albums.push({
        id: browseId.replace(/^VL/, ''),
        title: titleText,
        cover: bestCover(cardThumbs, 544),
        subtitle: subParts.join(' · ') || (pageType === 'MUSIC_PAGE_TYPE_ALBUM' ? 'Album' : 'Playlist'),
      });
    } else if (watchVid) {
      const artistParts = subParts.filter(
        (t) =>
          !/\b(aufrufe|views|wiedergaben|plays|songs?|titel|video)\b/i.test(t) &&
          !/^\d[\d.,\s]*$/.test(t) &&
          !/^(\d{1,2}:)?\d{1,2}:\d{2}$/.test(t)
      );
      tracks.push({
        id: watchVid,
        title: titleText,
        artist: artistParts.join(', ') || profileName,
        cover: bestCover(cardThumbs, 1080) || profileCover || `https://i.ytimg.com/vi/${watchVid}/hqdefault.jpg`,
        ...(aid.startsWith('UC') ? { artistId: aid } : {}),
      });
    } else if (browseId.startsWith('UC') && browseId !== aid) {
      related.push({
        id: browseId,
        name: titleText,
        cover: bestCover(cardThumbs, 720),
        subtitle: pageType === 'MUSIC_PAGE_TYPE_USER_CHANNEL' ? 'Community-Profil' : 'Künstler',
      });
    }
  }
}

function parseProfileFromBrowse(data: Record<string, unknown> | null, aid: string): ParsedProfile | null {
  if (!data) return null;
  const headerObj = (data.header || {}) as Record<string, unknown>;
  const immersive = headerObj.musicImmersiveHeaderRenderer as Record<string, unknown> | undefined;
  const visual = headerObj.musicVisualHeaderRenderer as Record<string, unknown> | undefined;
  const responsive = headerObj.musicResponsiveHeaderRenderer as Record<string, unknown> | undefined;
  const basic = headerObj.musicHeaderRenderer as Record<string, unknown> | undefined;
  const c4 = headerObj.c4TabbedHeaderRenderer as Record<string, unknown> | undefined;
  const pageHdr = headerObj.pageHeaderRenderer as Record<string, unknown> | undefined;

  const h = (immersive || visual || responsive || basic || c4 || pageHdr ||
    findFirstByKey(data, 'musicImmersiveHeaderRenderer') ||
    findFirstByKey(data, 'musicVisualHeaderRenderer') ||
    findFirstByKey(data, 'c4TabbedHeaderRenderer') ||
    {}) as Record<string, unknown>;

  const isCommunity = Boolean(!immersive && (visual || c4 || pageHdr));

  const dynTitle = (findFirstByKey(h, 'dynamicTextViewModel') as { text?: { content?: string } } | null)?.text?.content;
  const name = cleanText(
    runsText(h.title) ||
      (typeof h.title === 'string' ? h.title : '') ||
      (typeof h.pageTitle === 'string' ? h.pageTitle : '') ||
      dynTitle ||
      ''
  );

  let thumbs = extractThumbs(h);
  if (!thumbs.length) {
    const avSources = (findFirstByKey(h, 'avatarViewModel') as { image?: { sources?: ThumbnailFull[] } } | null)?.image?.sources;
    if (Array.isArray(avSources)) thumbs = avSources;
  }
  const cover = bestCover(thumbs, 1440, true);

  const subBtn = (h.subscriptionButton as {
    subscribeButtonRenderer?: {
      subscriberCountText?: unknown;
      longSubscriberCountText?: unknown;
    };
  } | undefined)?.subscribeButtonRenderer;
  const subscribers =
    runsText(subBtn?.subscriberCountText) ||
    runsText(subBtn?.longSubscriberCountText) ||
    runsText(h.subscriberCountText) ||
    '';
  const monthlyListeners = runsText(h.monthlyListenerCount);
  const description = cleanText(runsText(h.description) || findRunsText(data, 'musicDescriptionShelfRenderer'));

  const tracks: TrackItem[] = [];
  const albums: CardItem[] = [];
  const related: CardItem[] = [];
  const moreEndpoints: { browseId: string; params?: string }[] = [];

  parseProfileShelves(data.contents ?? data, aid, name, cover, tracks, albums, related, moreEndpoints);

  return {
    name,
    cover,
    subscribers,
    monthlyListeners,
    description,
    isCommunity,
    tracks: uniqueById(tracks),
    albums: uniqueById(albums),
    related: uniqueById(related),
    moreEndpoints,
  };
}

async function handleArtist(aid: string) {
  const yt = await getClient();
  const [rawData, a, allSongs] = await Promise.all([
    safe(() => ytPost(yt, 'browse', { browseId: aid }), null),
    safe(() => yt.getArtist(aid), null),
    safe(() => yt.getArtistSongs(aid), [] as SongDetailed[]),
  ]);

  const parsed = parseProfileFromBrowse(rawData, aid);
  const profileName = cleanText(a?.name) || parsed?.name || '';
  const profileCover = bestCover(a?.thumbnails, 1440, true) || parsed?.cover || '';

  const tracks = uniqueById([
    ...(allSongs.length ? allSongs.slice(0, 30) : a?.topSongs || []).map((t) => toTrack(t)),
    ...(parsed?.tracks || []),
  ]);
  const albums = uniqueById([
    ...(a?.topAlbums || []).map((p) => toAlbumCard(p, 'Album')),
    ...(a?.topSingles || []).map((p) => toAlbumCard(p, 'Single')),
    ...(a?.featuredOn || []).map((p) => toPlaylistCard(p)),
    ...(parsed?.albums || []),
  ]);
  const related = uniqueById([
    ...(a?.similarArtists || []).map(toArtistCard),
    ...(parsed?.related || []),
  ]);

  if (parsed?.moreEndpoints.length && (tracks.length < 6 || albums.length === 0)) {
    const seenEp = new Set<string>();
    const toFetch = parsed.moreEndpoints.filter((ep) => {
      const k = `${ep.browseId}|${ep.params || ''}`;
      if (seenEp.has(k)) return false;
      seenEp.add(k);
      return true;
    }).slice(0, 2);

    const extraPages = await Promise.all(
      toFetch.map((ep) => safe(() => ytPost(yt, 'browse', ep), null))
    );
    const extraTracks: TrackItem[] = [];
    const extraAlbums: CardItem[] = [];
    const extraRelated: CardItem[] = [];
    for (const page of extraPages) {
      if (page) {
        parseProfileShelves(page.contents ?? page, aid, profileName, profileCover, extraTracks, extraAlbums, extraRelated, []);
      }
    }
    tracks.push(...extraTracks);
    albums.push(...extraAlbums);
    related.push(...extraRelated);
  }

  const finalTracks = uniqueById(tracks).slice(0, 35);
  const finalAlbums = uniqueById(albums);
  const finalRelated = uniqueById(related);

  if (!profileName && !finalTracks.length && !finalAlbums.length && !finalRelated.length) {
    return null;
  }

  return {
    name: profileName || 'Profil',
    cover: profileCover || finalTracks[0]?.cover || finalAlbums[0]?.cover || '',
    subscribers: parsed?.subscribers || '',
    monthlyListeners: parsed?.monthlyListeners || '',
    description: parsed?.description || '',
    ...(parsed?.isCommunity && !a ? { isCommunity: true } : {}),
    tracks: finalTracks,
    albums: finalAlbums,
    related: finalRelated,
  };
}

function findFirstByKey(obj: unknown, key: string): unknown {
  if (!obj || typeof obj !== 'object') return null;
  const stack: unknown[] = [obj];
  while (stack.length) {
    const cur = stack.pop();
    if (!cur || typeof cur !== 'object') continue;
    if (Array.isArray(cur)) {
      for (const v of cur) if (v && typeof v === 'object') stack.push(v);
      continue;
    }
    const rec = cur as Record<string, unknown>;
    if (key in rec) return rec[key];
    for (const v of Object.values(rec)) {
      if (v && typeof v === 'object') stack.push(v);
    }
  }
  return null;
}

function runsText(obj: unknown): string {
  const runs = (obj as { runs?: { text?: string }[] } | undefined)?.runs;
  if (!Array.isArray(runs)) return '';
  return runs.map((r) => r?.text || '').join('').trim();
}

async function browseYtm(browseId: string): Promise<Record<string, unknown> | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 6000);
  try {
    const r = await fetch('https://music.youtube.com/youtubei/v1/browse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
      signal: ctrl.signal,
      body: JSON.stringify({
        context: { client: { clientName: 'WEB_REMIX', clientVersion: '1.20240101.01.00', hl: 'de', gl: 'DE' } },
        browseId,
      }),
    });
    if (!r.ok) return null;
    return (await r.json()) as Record<string, unknown>;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchAlbumDirect(rawPid: string) {
  let pid = rawPid;
  if (pid.startsWith('OLAK')) {
    const plData = await browseYtm(`VL${pid}`);
    const match = plData ? JSON.stringify(plData).match(/MPRE[A-Za-z0-9_-]+/) : null;
    if (match) pid = match[0];
  }
  const data = await browseYtm(pid);
  if (!data) return null;

  const hdr = (findFirstByKey(data, 'musicResponsiveHeaderRenderer') ||
    findFirstByKey(data, 'musicDetailHeaderRenderer') ||
    {}) as Record<string, unknown>;

  const title = cleanText(runsText(hdr.title));
  const thumbObj = (hdr.thumbnail || {}) as {
    musicThumbnailRenderer?: { thumbnail?: { thumbnails?: ThumbnailFull[] } };
    croppedSquareThumbnailRenderer?: { thumbnail?: { thumbnails?: ThumbnailFull[] } };
  };
  const thumbs =
    thumbObj.musicThumbnailRenderer?.thumbnail?.thumbnails ||
    thumbObj.croppedSquareThumbnailRenderer?.thumbnail?.thumbnails ||
    [];
  const cover = bestCover(thumbs, 1080);

  const subRuns = ((hdr.subtitle as { runs?: { text?: string; navigationEndpoint?: { browseEndpoint?: { browseId?: string } } }[] } | undefined)?.runs || []);
  const subParts = subRuns.map((r) => cleanText(r.text)).filter((t) => t && !t.includes('•'));
  const kind = subParts[0] || 'Album';
  const year = subParts.slice(1).find((p) => /^\d{4}$/.test(p)) || '';

  const strapRuns = ((hdr.straplineTextOne as { runs?: { text?: string }[] } | undefined)?.runs || []);
  let artistNames = strapRuns
    .map((r) => cleanText(r.text))
    .filter((t) => t && !/^[&,·•]+$/.test(t))
    .join(', ');

  if (!artistNames) {
    const artistRun = subRuns.find((r) => r?.navigationEndpoint?.browseEndpoint?.browseId?.startsWith('UC'));
    if (artistRun?.text) artistNames = cleanText(artistRun.text);
  }

  const subtitle = [kind, artistNames, year].filter(Boolean).join(' · ');
  const descObj = hdr.description as { description?: unknown } | undefined;
  const description = cleanText(runsText(descObj) || runsText(descObj?.description));

  const shelf = (findFirstByKey(data.contents, 'musicShelfRenderer') ||
    findFirstByKey(data.contents, 'musicPlaylistShelfRenderer') ||
    {}) as { contents?: { musicResponsiveListItemRenderer?: Record<string, unknown> }[] };

  const tracks: TrackItem[] = [];
  const seen = new Set<string>();
  for (const entry of shelf.contents || []) {
    const item = entry?.musicResponsiveListItemRenderer;
    if (!item) continue;
    const vid =
      (item.playlistItemData as { videoId?: string } | undefined)?.videoId ||
      ((findFirstByKey(item, 'watchEndpoint') as { videoId?: string } | null)?.videoId ?? '');
    if (!vid || seen.has(vid)) continue;
    seen.add(vid);

    const flex = (item.flexColumns as { musicResponsiveListItemFlexColumnRenderer?: { text?: { runs?: { text?: string }[] } } }[]) || [];
    const tTitle = cleanText(runsText(flex[0]?.musicResponsiveListItemFlexColumnRenderer?.text));
    const runs1 = flex[1]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs || [];
    const tArtists = runs1
      .map((r) => cleanText(r.text))
      .filter((t) => t && !/^[&,·•]+$/.test(t) && !/\b(Wiedergaben|plays|views)\b/i.test(t));
    const tArtist = tArtists.join(', ') || artistNames;
    const itemThumbs = (item.thumbnail as { musicThumbnailRenderer?: { thumbnail?: { thumbnails?: ThumbnailFull[] } } } | undefined)
      ?.musicThumbnailRenderer?.thumbnail?.thumbnails;
    const tCover = bestCover(itemThumbs, 1080) || cover || `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`;

    tracks.push({
      id: vid,
      title: tTitle || 'Song',
      artist: tArtist,
      cover: tCover,
      albumId: pid,
      ...(title ? { album: title } : {}),
    });
  }

  if (!title && !tracks.length) return null;
  return {
    title,
    subtitle: subtitle || 'Album',
    cover: cover || tracks[0]?.cover || '',
    description,
    tracks,
  };
}

async function handlePlaylist(pid: string) {
  const yt = await getClient();
  if (pid.startsWith('MPRE') || pid.startsWith('OLAK')) {
    const album = await safe(() => yt.getAlbum(pid), null);
    if (album && (album.songs?.length || album.name)) {
      const cover = bestCover(album.thumbnails, 1080);
      const names = (album.artists || []).map((x) => x.name).filter(Boolean).join(', ');
      const tracks = uniqueById((album.songs || []).map((s) => toTrack(s, cover, album.albumId || pid, album.name || ''))).map((t) =>
        !t.artist && names ? { ...t, artist: names } : t
      );
      const subtitle = ['Album', names, album.year ? String(album.year) : ''].filter(Boolean).join(' · ');
      return {
        title: album.name || '',
        subtitle,
        cover,
        description: '',
        tracks,
      };
    }
    return fetchAlbumDirect(pid);
  }

  const normalizedId = pid.startsWith('VL') ? pid.slice(2) : pid;
  const [pl, videos] = await Promise.all([
    yt.getPlaylist(normalizedId),
    yt.getPlaylistVideos(normalizedId),
  ]);
  const cover = bestCover(pl.thumbnails, 1080);
  const tracks = uniqueById(videos.map((v) => toTrack(v, cover)));
  return {
    title: pl.name || '',
    subtitle: pl.artist?.name || 'Playlist',
    cover,
    description: '',
    tracks,
  };
}

async function handleSong(vid: string, qHint = '') {
  const yt = await getClient();
  let title = '', artist = '', artistId = '', cover = `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`, albumId = '', albumName = '';
  let nextJson: Record<string, unknown> | null = null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 3500);
  try {
    const r = await fetch('https://music.youtube.com/youtubei/v1/next', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
      signal: ctrl.signal,
      body: JSON.stringify({
        context: { client: { clientName: 'WEB_REMIX', clientVersion: '1.20240101.01.00', hl: 'de', gl: 'DE' } },
        videoId: vid,
      }),
    });
    if (r.ok) nextJson = (await r.json()) as Record<string, unknown>;
  } catch (_) {} finally {
    clearTimeout(timer);
  }
  if (!nextJson) {
    nextJson = await safe(() => ytPost(yt, 'next', { videoId: vid }), null);
  }
  if (nextJson) {
    const panel = (nextJson as {
      contents?: {
        singleColumnMusicWatchNextResultsRenderer?: {
          tabbedRenderer?: {
            watchNextTabbedResultsRenderer?: {
              tabs?: {
                tabRenderer?: {
                  content?: {
                    musicQueueRenderer?: {
                      content?: {
                        playlistPanelRenderer?: {
                          contents?: { playlistPanelVideoRenderer?: Record<string, unknown> }[];
                        };
                      };
                    };
                  };
                };
              }[];
            };
          };
        };
      };
    })?.contents?.singleColumnMusicWatchNextResultsRenderer?.tabbedRenderer?.watchNextTabbedResultsRenderer?.tabs?.[0]?.tabRenderer?.content?.musicQueueRenderer?.content?.playlistPanelRenderer?.contents?.[0]?.playlistPanelVideoRenderer;

    if (panel) {
      const titleRuns = (panel.title as { runs?: { text?: string }[] } | undefined)?.runs || [];
      title = cleanText(titleRuns.map((x) => x.text || '').join(''));
      type BrowseRun = { text?: string; navigationEndpoint?: { browseEndpoint?: { browseId?: string; browseEndpointContextSupportedConfigs?: { browseEndpointContextMusicConfig?: { pageType?: string } } } } };
      const byRuns = (panel.longBylineText as { runs?: BrowseRun[] } | undefined)?.runs
        || (panel.shortBylineText as { runs?: BrowseRun[] } | undefined)?.runs
        || [];
      const artistParts: string[] = [];
      let sep = false;
      for (const run of byRuns) {
        const txt = cleanText(run.text);
        if (!txt) continue;
        if (txt.includes('•')) { sep = true; continue; }
        const bid = run.navigationEndpoint?.browseEndpoint?.browseId || '';
        const pt = run.navigationEndpoint?.browseEndpoint?.browseEndpointContextSupportedConfigs?.browseEndpointContextMusicConfig?.pageType || '';
        if (bid.startsWith('MPRE') || bid.startsWith('OLAK') || pt === 'MUSIC_PAGE_TYPE_ALBUM') {
          if (!albumId && bid) albumId = bid;
          if (!albumName) albumName = txt;
        } else if (!sep && !/^[&,·]+$/.test(txt)) {
          artistParts.push(txt);
          if (!artistId && bid.startsWith('UC')) artistId = bid;
        }
      }
      artist = artistParts.join(', ');
      if (!albumId) {
        const m = JSON.stringify(panel).match(/MPRE[A-Za-z0-9_-]+/);
        if (m) albumId = m[0];
      }
      const thumbs = (panel.thumbnail as { thumbnails?: ThumbnailFull[] } | undefined)?.thumbnails;
      const c = bestCover(thumbs, 1080);
      if (c) cover = c;
    }
  }

  if (!artistId || !title) {
    const vInfo = await safe(() => yt.getVideo(vid), null);
    if (vInfo) {
      if (!title && vInfo.name) title = cleanText(vInfo.name);
      if (!artist && vInfo.artist?.name) artist = cleanText(vInfo.artist.name);
      if (!artistId && vInfo.artist?.artistId?.startsWith('UC')) artistId = vInfo.artist.artistId;
      const vc = bestCover(vInfo.thumbnails, 1080);
      if (vc && cover.includes('ytimg.com')) cover = vc;
    }
  }

  const searchQuery = qHint || [title, artist].filter(Boolean).join(' ');
  if ((!albumId || !albumName) && searchQuery) {
    const songs = await safe(() => yt.searchSongs(searchQuery, { limit: 3 }), []);
    const pick = songs.find((s) => s.videoId === vid) || songs[0];
    if (pick) {
      if (!title) title = cleanText(pick.name);
      if (!artist) artist = cleanText(pick.artist?.name);
      if (!artistId && pick.videoId === vid && pick.artist?.artistId) artistId = pick.artist.artistId;
      if (!albumId && pick.album?.albumId) albumId = pick.album.albumId;
      if (!albumName && pick.album?.name) albumName = cleanText(pick.album.name);
      const c = bestCover(pick.thumbnails, 1080);
      if (c && cover.includes('ytimg.com')) cover = c;
    }
  }

  if (!title && !albumId && !artistId) return null;
  const track: TrackItem = { id: vid, title: title || 'Song', artist, cover, ...(artistId ? { artistId } : {}), ...(albumId ? { albumId } : {}), ...(albumName ? { album: albumName } : {}) };
  return { track, albumId, ...(albumName ? { album: albumName } : {}) };
}

async function translateGoogleChunk(text: string, target: string): Promise<{ text: string; lang: string }> {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(target)}&dt=t&q=${encodeURIComponent(text)}`;
  const r = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
  });
  if (!r.ok) throw new Error('translate upstream failed');
  const data = (await r.json()) as [Array<[string, string]>?, unknown?, string?];
  const joined = Array.isArray(data?.[0]) ? data[0].map((seg) => (Array.isArray(seg) ? String(seg[0] || '') : '')).join('') : '';
  const lang = typeof data?.[2] === 'string' ? data[2] : '';
  return { text: joined, lang };
}

async function handleTranslateLines(rawLines: unknown, rawTarget: unknown): Promise<{ lines: string[]; detectedLang: string }> {
  const target = typeof rawTarget === 'string' && /^[a-z]{2}(?:-[A-Za-z]{2,4})?$/.test(rawTarget.trim()) ? rawTarget.trim() : 'de';
  const lines = Array.isArray(rawLines)
    ? rawLines.slice(0, 220).map((x) => String(x ?? '').replace(/\r?\n/g, ' ').trim().slice(0, 300))
    : [];
  if (!lines.length) return { lines: [], detectedLang: '' };

  const out = new Array<string>(lines.length).fill('');
  const nonEmptyIdx: number[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (lines[i]) nonEmptyIdx.push(i);
  }
  if (!nonEmptyIdx.length) return { lines, detectedLang: '' };

  const chunks: number[][] = [];
  let curChunk: number[] = [];
  let curChars = 0;
  for (const idx of nonEmptyIdx) {
    const len = lines[idx].length + 1;
    if (curChunk.length && (curChars + len > 1100 || curChunk.length >= 28)) {
      chunks.push(curChunk);
      curChunk = [];
      curChars = 0;
    }
    curChunk.push(idx);
    curChars += len;
  }
  if (curChunk.length) chunks.push(curChunk);

  let detectedLang = '';
  for (const idxs of chunks) {
    const batch = idxs.map((i) => lines[i]).join('\n');
    const res = await translateGoogleChunk(batch, target);
    if (!detectedLang && res.lang) detectedLang = res.lang;
    const parts = res.text.split(/\r?\n/).map((s) => s.trim());
    if (parts.length === idxs.length) {
      for (let j = 0; j < idxs.length; j++) out[idxs[j]] = parts[j] || lines[idxs[j]];
    } else {
      const singles = await Promise.all(
        idxs.map(async (i) => {
          try {
            const s = await translateGoogleChunk(lines[i], target);
            if (!detectedLang && s.lang) detectedLang = s.lang;
            return s.text.trim() || lines[i];
          } catch {
            return lines[i];
          }
        })
      );
      for (let j = 0; j < idxs.length; j++) out[idxs[j]] = singles[j];
    }
  }
  return { lines: out, detectedLang };
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));

app.post('/api/music', async (req: Request, res: Response) => {
  const mode = typeof req.query.mode === 'string' ? req.query.mode.trim() : '';
  if (mode !== 'translate') {
    res.status(400).json({ error: 'Ungültiger Modus.' });
    return;
  }
  try {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as { lines?: unknown; target?: unknown };
    const result = await handleTranslateLines(body.lines, body.target);
    if (!result.lines.length) {
      res.status(400).json({ error: 'Keine Songtextzeilen übergeben.' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json(result);
  } catch (err) {
    console.warn('translate failed:', err);
    res.status(502).json({ error: 'Übersetzung gerade nicht erreichbar.' });
  }
});

app.get('/api/music', async (req: Request, res: Response) => {
  const get = (key: string, maxLen = 200) => {
    const val = req.query[key];
    return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
  };

  const mode = get('mode');
  const q = get('q');
  const pid = get('id');

  if (mode === 'artist' || mode === 'playlist' || mode === 'radio' || mode === 'song') {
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
    } else if (mode === 'song') {
      result = await handleSong(pid, q);
    } else {
      result = await handleFind(q);
    }

    const empty =
      !result ||
      (mode === 'home' &&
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

// Health endpoint for fast connectivity & streaming capability checks
app.get('/api/health', (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ ok: true, streamEnabled: Boolean(process.env.YT_COOKIES), ts: Date.now() });
});

// Serve only public frontend assets (never server.ts, package.json, .env, etc.)
const PUBLIC_FILES: Record<string, string> = {
  '/': 'index.html',
  '/index.html': 'index.html',
  '/mobile.css': 'mobile.css',
  '/mobile.js': 'mobile.js',
  '/mobile-firebase.js': 'mobile-firebase.js',
  '/pc': 'pc.html',
  '/pc.html': 'pc.html',
  '/youfy-cache.js': 'youfy-cache.js',
  '/youfy-net.js': 'youfy-net.js',
  '/icon.svg': 'icon.svg',
  '/icon-192.png': 'icon-192.png',
  '/icon-512.png': 'icon-512.png',
  '/manifest.webmanifest': 'manifest.webmanifest',
  '/src/assets/images/connect_promo_card_1798117953270.jpg': 'src/assets/images/connect_promo_card_1798117953270.jpg',
  '/src/assets/audio/end_session.mp3': 'src/assets/audio/end_session.mp3',
  '/src/assets/audio/no_internet.mp3': 'src/assets/audio/no_internet.mp3',
};

app.get(Object.keys(PUBLIC_FILES), (req: Request, res: Response) => {
  const rel = PUBLIC_FILES[req.path];
  if (!rel) {
    res.status(404).end();
    return;
  }
  if (rel === 'index.html') {
    res.setHeader('Permissions-Policy', 'screen-wake-lock=()');
  }
  res.sendFile(path.join(__dirname, rel), (err) => {
    if (err && !res.headersSent) res.status(404).end();
  });
});

app.use((_req: Request, res: Response) => {
  res.setHeader('Permissions-Policy', 'screen-wake-lock=()');
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Youfy server listening on http://${HOST}:${PORT}`);
});
