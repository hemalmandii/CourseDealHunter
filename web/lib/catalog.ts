export type Course = {
  id: string;
  title: string;
  last_seen_at: string;
  thumbnail_url?: string;
  rating_value?: number;
  review_count?: number;
  duration_text?: string;
  badge?: string;
};

// This cache is public. Load bookmarks separately on the user's own device.
export async function getCatalog(): Promise<Course[] | null> {
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!key || !url) return null;
  const rows = new Map<string, Course>();
  try {
    const signal = AbortSignal.timeout(8500);
    for (let offset = 0; ; offset += 100) {
      const response = await fetch(url + '/rest/v1/rpc/get_home_feed', {
        method: 'POST',
        headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_limit: 100, p_offset: offset, p_device_id: null }),
        next: { revalidate: 180 },
        signal,
      });
      if (!response.ok) throw new Error('Feed HTTP ' + response.status);
      const batch = await response.json();
      if (!Array.isArray(batch)) throw new Error('Invalid course feed');
      const previous = rows.size;
      for (const { id, title, last_seen_at, thumbnail_url, rating_value, review_count, duration_text, badge } of batch) {
        rows.set(id, { id, title, last_seen_at, thumbnail_url, rating_value, review_count, duration_text, badge });
      }
      if (batch.length < 100 || previous === rows.size) break;
    }
    return [...rows.values()].filter(row => Date.parse(row.last_seen_at) > Date.now() - 72 * 3600000);
  } catch (error) {
    console.error('Unable to refresh SkillLoot courses', error);
    return null;
  }
}
