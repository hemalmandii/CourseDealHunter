import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { fetchDeal } from '@/lib/api';
import { getCatalog, type Course } from '@/lib/catalog';
import { CATEGORIES } from '@/lib/categories';
import { SITE_URL, truncate, jsonLdScript } from '@/lib/seo';
import { DealDetail } from './DealDetail';

export const dynamic = 'force-dynamic';

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const deal = await fetchDeal(id);
  if (!deal) {
    return { title: 'Free Udemy course deal' };
  }
  const title = `${deal.title} — Free on Udemy`;
  const description = deal.description_snippet
    ? truncate(deal.description_snippet, 155)
    : `Get “${deal.title}” free on Udemy. SkillLoot checks for new free courses every 6 hours — see if this offer is still live.`;
  const image = deal.thumbnail_url && !String(deal.thumbnail_url).includes('placeholder') ? deal.thumbnail_url : undefined;

  return {
    title,
    description,
    alternates: { canonical: `/deal/${deal.id}` },
    openGraph: {
      title: `${title} | SkillLoot`,
      description,
      url: `${SITE_URL}/deal/${deal.id}`,
      type: 'article',
      images: image ? [{ url: image }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | SkillLoot`,
      description,
    },
  };
}

export default async function DealDetailPage({ params }: PageProps) {
  const { id } = await params;
  const [deal, catalog] = await Promise.all([fetchDeal(id), getCatalog()]);
  if (!deal) notFound();

  // Related courses: prefer the same topics, then fill with the latest deals.
  let related: Course[] = [];
  if (catalog?.length) {
    const title = String(deal?.title ?? '');
    const topics = CATEGORIES.filter(category => category.keywords.test(title));
    const sameTopic = topics.length
      ? catalog.filter(course => course.id !== id && topics.some(topic => topic.keywords.test(course.title)))
      : [];
    const rest = catalog.filter(course => course.id !== id && !sameTopic.includes(course));
    related = [...sameTopic, ...rest].slice(0, 4);
  }

  const jsonLd = deal
    ? {
        '@context': 'https://schema.org',
        '@type': 'Course',
        name: deal.title,
        description: deal.description_snippet || `Free Udemy course: ${deal.title}. Checked daily by SkillLoot.`,
        url: `${SITE_URL}/deal/${deal.id}`,
        ...(deal.thumbnail_url && !String(deal.thumbnail_url).includes('placeholder') ? { image: deal.thumbnail_url } : {}),
        provider: { '@type': 'Organization', name: 'Udemy', sameAs: 'https://www.udemy.com/' },
        ...(Number(deal.rating_value) > 0 && deal.review_count
          ? {
              aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: String(deal.rating_value),
                reviewCount: String(deal.review_count),
              },
            }
          : {}),
        offers: {
          '@type': 'Offer',
          category: 'Free',
          price: '0',
          priceCurrency: 'USD',
          availability:
            deal.badge === 'Likely Expired' ? 'https://schema.org/Discontinued' : 'https://schema.org/InStock',
          url: deal.udemy_url || deal.coursesity_detail_url || `${SITE_URL}/deal/${deal.id}`,
        },
      }
    : null;

  return (
    <>
      {jsonLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }} />
      )}
      <DealDetail id={id} initialDeal={deal} related={related} />
    </>
  );
}
