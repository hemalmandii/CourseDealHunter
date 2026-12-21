import type { Metadata } from 'next';
import { getCatalog } from '@/lib/catalog';
import { ExploreCourses } from './ExploreCourses';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Explore Free Udemy Courses',
  description:
    'Search every active free Udemy course deal — Python, web development, AI, Excel, design, marketing and more. Updated every 6 hours by SkillLoot.',
  alternates: { canonical: '/explore' },
  openGraph: {
    title: 'Explore Free Udemy Courses | SkillLoot',
    description: 'Search every active free Udemy course deal — updated every 6 hours by SkillLoot.',
    url: 'https://www.skillloot.tech/explore',
  },
};

export default async function ExplorePage() {
  return <ExploreCourses courses={await getCatalog()} />;
}
