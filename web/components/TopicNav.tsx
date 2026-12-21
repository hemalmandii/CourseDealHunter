import Link from 'next/link';
import { CATEGORIES } from '@/lib/categories';
import styles from './TopicNav.module.css';

export function TopicNav({ active }: { active?: string }) {
  return (
    <nav className={styles.nav} aria-label="Browse free courses by topic">
      {CATEGORIES.map(category => (
        <Link
          key={category.slug}
          href={`/category/${category.slug}`}
          className={`${styles.chip} ${active === category.slug ? styles.chipActive : ''}`}
        >
          {category.name}
        </Link>
      ))}
    </nav>
  );
}
