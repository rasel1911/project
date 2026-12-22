const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtu.be',
])

export function getYouTubeVideoId(value: string): string | null {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || !YOUTUBE_HOSTS.has(url.hostname.toLowerCase())) return null

    const segments = url.pathname.split('/').filter(Boolean)
    const videoId = url.hostname.endsWith('youtu.be')
      ? segments[0]
      : url.pathname === '/watch'
        ? url.searchParams.get('v')
        : ['embed', 'shorts', 'live'].includes(segments[0] ?? '')
          ? segments[1]
          : null

    return videoId && /^[a-zA-Z0-9_-]{11}$/.test(videoId) ? videoId : null
  } catch {
    return null
  }
}
