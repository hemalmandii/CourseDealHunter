import type { Metadata } from 'next';
import Link from 'next/link';
import { getCatalog } from '@/lib/catalog';
import { CourseGrid, FeedMessage } from '@/components/CourseGrid';
import { TopicNav } from '@/components/TopicNav';
import { SITE_URL, todayIst } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const date = todayIst();
  const title = `Free Udemy Courses Today (${date}) — New 100% Off Deals`;
  const description =
    'Every free Udemy course added today — 100% off coupons checked by SkillLoot and refreshed every 6 hours. Browse, save and vote on today’s free courses.';
  return {
    title,
    description,
    alternates: { canonical: '/today' },
    openGraph: { title: `${title} | SkillLoot`, description, url: `${SITE_URL}/today` },
  };
}

export default async function TodayPage() {
  const courses = await getCatalog();
  const fresh = (courses ?? []).filter(course => course.badge === 'New');
  const date = todayIst();

  return (
    <div style={{ padding: '40px 0 64px' }}>
      <div className="container">
        <nav aria-label="Breadcrumb" style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-text-secondary)', marginBottom: 12 }}>
          <Link href="/">Home</Link> › <span>Today</span>
        </nav>

        <div style={{ maxWidth: 760, marginBottom: 28 }}>
          <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.6rem)', fontWeight: 900, lineHeight: 1.15, marginBottom: 12 }}>
            Free Udemy courses added today
          </h1>
          <p style={{ fontSize: 16, color: 'var(--color-text-secondary)', lineHeight: 1.7 }}>
            {date} · {fresh.length} new free {fresh.length === 1 ? 'course' : 'courses'} in the last 24 hours.
            We check for new 100% off Udemy coupons every six hours — confirm the price is ₹0 before enrolling.
          </p>
        </div>

        {courses === null ? (
          <FeedMessage failed />
        ) : fresh.length > 0 ? (
          <CourseGrid courses={fresh} />
        ) : (
          <div role="status" style={{ textAlign: 'center', padding: '28px 0' }}>
            <h3>No new courses in the last 24 hours</h3>
            <p style={{ margin: '10px 0 18px' }}>We check for fresh Udemy coupons every six hours. Meanwhile, browse the active offers.</p>
            <Link href="/explore" className="btn btn-primary">Browse active offers</Link>
          </div>
        )}

        <h2 style={{ fontSize: 20, fontWeight: 900, margin: '44px 0 14px' }}>Browse free courses by topic</h2>
        <TopicNav />

        <p style={{ marginTop: 28 }}>
          <Link href="/explore" className="btn btn-primary">Browse all active offers</Link>
        </p>
      </div>
    </div>
  );
}
