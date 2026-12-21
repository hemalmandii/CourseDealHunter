import type { NextConfig } from "next";

// Don't publish a broken catalog when a production variable is mistyped.
if (process.env.VERCEL_ENV === 'production') {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !URL.canParse(url) || new URL(url).protocol !== 'https:' ||
      new URL(url).origin !== url || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()) {
    throw new Error('Set a valid HTTPS Supabase origin and the public API key before deploying SkillLoot.');
  }
}

const nextConfig: NextConfig = {};
export default nextConfig;
