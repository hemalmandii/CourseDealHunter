import type { Metadata } from 'next';
import { getCatalog } from '@/lib/catalog';
import { CourseGrid, FeedMessage } from '@/components/CourseGrid';
import { TopicNav } from '@/components/TopicNav';
import { PhoneCarousel } from './PhoneCarousel';
import { Search, Zap, BookOpen, Smartphone, ArrowRight, TrendingUp, Shield, Star } from 'lucide-react';
import Link from 'next/link';
import styles from './page.module.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

export default async function HomePage() {
  const courses = await getCatalog();
  const latest = courses?.length ? new Date(Math.max(...courses.map(row => Date.parse(row.last_seen_at)))) : null;
  const checked = latest?.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
  });

  return (
    <div className={styles.page}>
      {/* Hero Section */}
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.heroBadge}>
            <Zap size={14} />
            <span>{checked ? 'Last updated ' + checked + ' IST' : 'Free course finder'}</span>
          </div>
          <h1 className={styles.heroTitle}>
            Discover <span className={styles.heroHighlight}>Free Udemy</span> Courses
          </h1>
          <p className={styles.heroSubtitle}>
            We scour the internet for legitimate free Udemy courses so you don&apos;t have to.
            Save, vote, and level up while learning!
          </p>
          <div className={styles.heroCta}>
            <Link href="/explore" className="btn btn-primary btn-lg">
              <Search size={20} />
              Browse Courses
            </Link>
            <a
              href="https://play.google.com/store/apps/details?id=com.coursedealhunter.app"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-accent btn-lg"
            >
              <Smartphone size={20} />
              Get the App
            </a>
          </div>

          <div className={styles.heroStats}>
            <div className={styles.heroStat}>
              <BookOpen size={20} />
              <span className={styles.heroStatValue}>{courses?.length ?? '—'}</span>
              <span className={styles.heroStatLabel}>Active Offers</span>
            </div>
            <div className={styles.heroStatDivider} />
            <div className={styles.heroStat}>
              <TrendingUp size={20} />
              <span className={styles.heroStatValue}>{courses?.filter(row => row.badge === 'New').length ?? '—'}</span>
              <span className={styles.heroStatLabel}>Added in 24 hours</span>
            </div>
          </div>
        </div>

        {/* Decorative elements */}
        <div className={styles.heroDecor1}>🎯</div>
        <div className={styles.heroDecor2}>📚</div>
        <div className={styles.heroDecor3}>🎓</div>
      </section>

      {/* Featured Deals */}
      <section className={styles.section}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <h2>Latest Free Courses</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <Link href="/today" className={styles.viewAll}>
                New today <ArrowRight size={16} />
              </Link>
              <Link href="/explore" className={styles.viewAll}>
                View All <ArrowRight size={16} />
              </Link>
            </div>
          </div>

          {courses?.length ? <CourseGrid courses={courses.slice(0, 6)} /> : <FeedMessage failed={!courses} />}
        </div>
      </section>

      {/* Browse by topic */}
      <section className={styles.section}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <h2>Browse Free Courses by Topic</h2>
          </div>
          <TopicNav />
        </div>
      </section>

      {/* How It Works */}
      <section className={styles.howItWorks}>
        <div className="container">
          <h2 className={styles.sectionTitle}>How SkillLoot Works</h2>
          <div className={styles.stepsGrid}>
            <div className={`card ${styles.stepCard}`}>
              <div className={styles.stepNumber}>1</div>
              <Search size={32} className={styles.stepIcon} />
              <h3>We Find Deals</h3>
              <p>We check for new Udemy coupons every six hours. Confirm the price is zero before enrolling.</p>
            </div>
            <div className={`card ${styles.stepCard}`}>
              <div className={styles.stepNumber}>2</div>
              <Star size={32} className={styles.stepIcon} />
              <h3>You Save & Vote</h3>
              <p>Save courses you love and vote to verify if deals are still active.</p>
            </div>
            <div className={`card ${styles.stepCard}`}>
              <div className={styles.stepNumber}>3</div>
              <Shield size={32} className={styles.stepIcon} />
              <h3>Community Verifies</h3>
              <p>Votes from the community keep the deal list accurate and up-to-date.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Download App CTA */}
      <section className={styles.appCta}>
        <div className="container">
          <div className={`card card-accent ${styles.appCtaCard}`}>
            <div className={styles.appCtaContent}>
              <h2>Get SkillLoot on Android</h2>
              <p>Get push notifications for the hottest new free courses the moment they drop.</p>
              <a
                href="https://play.google.com/store/apps/details?id=com.coursedealhunter.app"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary btn-lg"
              >
                <Smartphone size={20} />
                Download on Play Store
              </a>
            </div>
            <PhoneCarousel />
          </div>
        </div>
      </section>
    </div>
  );
}
