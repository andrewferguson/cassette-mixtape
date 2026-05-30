const MAX_PAGES = 20;

export function extractPlaylistId(url) {
  try {
    const u = new URL(url);
    return u.searchParams.get('list');
  } catch {
    return null;
  }
}

function parseDuration(iso) {
  if (!iso) return 0;
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return 0;
  return (+(m[1] || 0)) * 3600 + (+(m[2] || 0)) * 60 + (+(m[3] || 0));
}

function parseApiError(status, body) {
  const reason = body?.error?.errors?.[0]?.reason;
  if (reason === 'keyInvalid') {
    return Object.assign(new Error('API key is invalid.'), { origin: 'setup' });
  }
  if (reason === 'quotaExceeded' || reason === 'dailyLimitExceeded') {
    return Object.assign(
      new Error('API quota exceeded — resets at midnight Pacific time.'),
      { origin: 'setup' }
    );
  }
  if (status === 403) {
    return Object.assign(new Error('Access denied (403).'), { origin: 'input' });
  }
  const msg = body?.error?.message || `HTTP ${status}`;
  return new Error(msg);
}

async function apiFetch(url) {
  const res = await fetch(url);
  const body = await res.json();
  if (!res.ok) throw parseApiError(res.status, body);
  return body;
}

async function fetchPlaylistItems(playlistId, apiKey, signal) {
  const items = [];
  let pageToken = '';
  let pages = 0;
  let truncated = false;

  while (pages < MAX_PAGES) {
    const url =
      `https://www.googleapis.com/youtube/v3/playlistItems` +
      `?part=snippet&maxResults=50&playlistId=${encodeURIComponent(playlistId)}` +
      `&key=${encodeURIComponent(apiKey)}` +
      (pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : '');

    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    const data = await apiFetch(url);
    const pageItems = data.items || [];

    if (pages === 0 && pageItems.length === 0) {
      throw Object.assign(new Error('Playlist not found or is private.'), { origin: 'input' });
    }

    for (const item of pageItems) {
      const videoId = item.snippet?.resourceId?.videoId;
      const title = item.snippet?.title || '(untitled)';
      const position = item.snippet?.position ?? items.length;
      if (videoId) items.push({ videoId, title, position });
    }

    pages++;
    if (!data.nextPageToken) break;
    if (pages >= MAX_PAGES) { truncated = true; break; }
    pageToken = data.nextPageToken;
  }

  return { items, truncated };
}

async function fetchVideoDurations(videoIds, apiKey, signal) {
  const durationMap = new Map();

  for (let i = 0; i < videoIds.length; i += 50) {
    const batch = videoIds.slice(i, i + 50);
    const url =
      `https://www.googleapis.com/youtube/v3/videos` +
      `?part=contentDetails&id=${batch.map(encodeURIComponent).join(',')}` +
      `&key=${encodeURIComponent(apiKey)}`;

    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    const data = await apiFetch(url);
    for (const item of data.items || []) {
      const dur = parseDuration(item.contentDetails?.duration);
      durationMap.set(item.id, dur);
    }
  }

  return durationMap;
}

export async function fetchPlaylist(url, apiKey, signal) {
  const playlistId = extractPlaylistId(url);
  if (!playlistId) {
    throw Object.assign(new Error('Could not find a playlist ID in this URL.'), { origin: 'input' });
  }

  const { items: playlistItems, truncated } = await fetchPlaylistItems(playlistId, apiKey, signal);

  // Fetch the playlist title
  let playlistTitle = '';
  try {
    const metaUrl =
      `https://www.googleapis.com/youtube/v3/playlists` +
      `?part=snippet&id=${encodeURIComponent(playlistId)}&key=${encodeURIComponent(apiKey)}`;
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    const meta = await apiFetch(metaUrl);
    playlistTitle = (meta.items || [])[0]?.snippet?.title || '';
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    // non-fatal — proceed without title
  }

  const videoIds = playlistItems.map(it => it.videoId);
  const durationMap = await fetchVideoDurations(videoIds, apiKey, signal);

  const songs = [];
  for (const item of playlistItems) {
    if (!durationMap.has(item.videoId)) {
      // deleted / private — omit silently
      console.warn('Skipping unavailable video:', item.videoId, item.title);
      continue;
    }
    const dur = durationMap.get(item.videoId);
    if (dur === 0) {
      console.warn('Skipping zero-duration video (live stream?):', item.videoId, item.title);
      continue;
    }
    songs.push({ id: item.videoId, title: item.title, durationSeconds: dur, position: item.position });
  }

  return { playlistTitle, songs, truncated };
}
