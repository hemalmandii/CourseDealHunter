import { getCatalog } from '@/lib/catalog';
import { ExploreCourses } from './ExploreCourses';

export const dynamic = 'force-dynamic';

export default async function ExplorePage() {
  return <ExploreCourses courses={await getCatalog()} />;
}
