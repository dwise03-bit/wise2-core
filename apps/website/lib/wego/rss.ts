import { PODCAST_RSS_URL } from './content';

export type Episode = { title: string; date: string; audio?: string; link?: string };

const pick = (xml: string, tag: string) => {
  const m = xml.match(new RegExp(`<${tag}[^>]*>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`, 'i'));
  return m ? m[1].trim() : '';
};

/** Reads a self-hosted (e.g. Castopod) RSS feed. Returns [] when not configured or unreachable. */
export async function getEpisodes(limit = 20): Promise<Episode[]> {
  if (!PODCAST_RSS_URL) return [];
  try {
    const res = await fetch(PODCAST_RSS_URL, { next: { revalidate: 900 } });
    if (!res.ok) return [];
    const xml = await res.text();
    return (xml.match(/<item[\s\S]*?<\/item>/gi) || []).slice(0, limit).map((it) => ({
      title: pick(it, 'title'),
      date: pick(it, 'pubDate'),
      link: pick(it, 'link') || undefined,
      audio: it.match(/<enclosure[^>]*url="([^"]+)"/i)?.[1],
    }));
  } catch {
    return [];
  }
}
