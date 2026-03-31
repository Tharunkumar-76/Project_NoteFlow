/**
 * YouTube URL parsing utilities for NoteFlow
 */

export interface YouTubeParsed {
  id: string;
  type: 'SINGLE' | 'PLAYLIST';
  thumbnailUrl: string;
  embedUrl: string;
}

/**
 * Parse a YouTube URL and extract video/playlist info.
 * Supports:
 *   - youtube.com/watch?v=VIDEO_ID
 *   - youtu.be/VIDEO_ID
 *   - youtube.com/embed/VIDEO_ID
 *   - youtube.com/playlist?list=PLAYLIST_ID
 *   - youtube.com/watch?v=VIDEO_ID&list=PLAYLIST_ID (treated as playlist when type is PLAYLIST)
 */
export function parseYouTubeUrl(
  url: string,
  preferType: 'SINGLE' | 'PLAYLIST' = 'SINGLE'
): YouTubeParsed | null {
  try {
    const trimmed = url.trim();
    // Handle youtu.be short links
    const shortMatch = trimmed.match(
      /(?:https?:\/\/)?(?:www\.)?youtu\.be\/([a-zA-Z0-9_-]{11})/
    );
    if (shortMatch) {
      const id = shortMatch[1];
      return {
        id,
        type: 'SINGLE',
        thumbnailUrl: getThumbnailUrl(id, 'SINGLE'),
        embedUrl: getEmbedUrl(id, 'SINGLE'),
      };
    }

    const parsed = new URL(trimmed);
    const hostname = parsed.hostname.replace('www.', '');

    if (hostname !== 'youtube.com' && hostname !== 'youtu.be') {
      return null;
    }

    // Playlist URL: /playlist?list=PLAYLIST_ID
    if (parsed.pathname === '/playlist') {
      const listId = parsed.searchParams.get('list');
      if (listId) {
        return {
          id: listId,
          type: 'PLAYLIST',
          thumbnailUrl: getThumbnailUrl(listId, 'PLAYLIST'),
          embedUrl: getEmbedUrl(listId, 'PLAYLIST'),
        };
      }
      return null;
    }

    // Embed URL: /embed/VIDEO_ID
    const embedMatch = parsed.pathname.match(/^\/embed\/([a-zA-Z0-9_-]{11})/);
    if (embedMatch) {
      const id = embedMatch[1];
      return {
        id,
        type: 'SINGLE',
        thumbnailUrl: getThumbnailUrl(id, 'SINGLE'),
        embedUrl: getEmbedUrl(id, 'SINGLE'),
      };
    }

    // Watch URL: /watch?v=VIDEO_ID (may also have &list=)
    const videoId = parsed.searchParams.get('v');
    const listId = parsed.searchParams.get('list');

    if (preferType === 'PLAYLIST' && listId) {
      return {
        id: listId,
        type: 'PLAYLIST',
        thumbnailUrl: getThumbnailUrl(listId, 'PLAYLIST'),
        embedUrl: getEmbedUrl(listId, 'PLAYLIST'),
      };
    }

    if (videoId && /^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return {
        id: videoId,
        type: 'SINGLE',
        thumbnailUrl: getThumbnailUrl(videoId, 'SINGLE'),
        embedUrl: getEmbedUrl(videoId, 'SINGLE'),
      };
    }

    return null;
  } catch {
    return null;
  }
}

function getThumbnailUrl(id: string, type: 'SINGLE' | 'PLAYLIST'): string {
  if (type === 'PLAYLIST') {
    // Playlists don't have a guaranteed thumbnail via img.youtube.com
    // Use a placeholder or the first video; for now use a generic approach
    return `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
  }
  return `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
}

function getEmbedUrl(id: string, type: 'SINGLE' | 'PLAYLIST'): string {
  if (type === 'PLAYLIST') {
    return `https://www.youtube.com/embed/videoseries?list=${id}`;
  }
  return `https://www.youtube.com/embed/${id}`;
}

/**
 * Validate that a string is a valid YouTube URL
 */
export function isValidYouTubeUrl(url: string): boolean {
  return parseYouTubeUrl(url) !== null;
}
