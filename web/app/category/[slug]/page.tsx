import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCatalog } from '@/lib/catalog';
import { categoryBySlug } from '@/lib/categories';
import { CourseGrid, FeedMessage } from '@/components/CourseGrid';
import { TopicNav } from '@/components/TopicNav';
import { SITE_URL, jsonLdScript } from '@/lib/seo';

export const dynamic = 'force-dynamic';

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = categoryBySlug(slug);
  if (!category) return { title: 'Free Courses' };
  return {
    title: category.metaTitle,
    description: category.metaDescription,
    alternates: { canonical: `/category/${category.slug}` },
    openGraph: {
      title: `${category.metaTitle} | SkillLoot`,
      description: category.metaDescription,
      url: `${SITE_URL}/category/${category.slug}`,
    },
  };
}

export default async function CategoryPage({ params }: PageProps) {
  const { slug } = await params;
  const category = categoryBySlug(slug);
  if (!category) notFound();

  const courses = await getCatalog();
  const matches = (courses ?? []).filter(course => category.keywords.test(course.title));

  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Explore', item: `${SITE_URL}/explore` },
      { '@type': 'ListItem', position: 3, name: category.name, item: `${SITE_URL}/category/${category.slug}` },
    ],
  };

  return (
    <div style={{ padding: '40px 0 64px' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(breadcrumbs) }} />
      <div className="container">
        <nav aria-label="Breadcrumb" style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-text-secondary)', marginBottom: 12 }}>
          <Link href="/">Home</Link> › <Link href="/explore">Explore</Link> › <span>{category.name}</span>
        </nav>

        <div style={{ maxWidth: 760, marginBottom: 28 }}>
          <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.6rem)', fontWeight: 900, lineHeight: 1.15, marginBottom: 12 }}>
            {category.heading}
          </h1>
          <p style={{ fontSize: 16, color: 'var(--color-text-secondary)', lineHeight: 1.7 }}>{category.intro}</p>
          {courses !== null && (
            <p style={{ marginTop: 10, fontSize: 14, fontWeight: 700, color: 'var(--color-text-secondary)' }}>
              {matches.length} free {category.name} {matches.length === 1 ? 'course' : 'courses'} active right now · updated every 6 hours
            </p>
          )}
        </div>

        {courses === null ? (
          <FeedMessage failed />
        ) : matches.length > 0 ? (
          <CourseGrid courses={matches} />
        ) : (
          <div role="status" style={{ textAlign: 'center', padding: '28px 0' }}>
            <h3>No {category.name} deals right now</h3>
            <p style={{ margin: '10px 0 18px' }}>New coupons are checked every six hours. See everything that’s active today.</p>
            <Link href="/explore" className="btn btn-primary">Browse active offers</Link>
          </div>
        )}

        <h2 style={{ fontSize: 20, fontWeight: 900, margin: '44px 0 14px' }}>More topics</h2>
        <TopicNav active={category.slug} />

        <p style={{ marginTop: 28 }}>
          <Link href="/today" className="btn btn-accent">New today</Link>{' '}
          <Link href="/explore" className="btn btn-primary">Browse all active offers</Link>
        </p>
      </div>
    </div>
  );
}
