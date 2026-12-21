'use client';

import { useState } from 'react';
import { Search, X } from 'lucide-react';
import { CourseGrid, FeedMessage } from '@/components/CourseGrid';
import type { Course } from '@/lib/catalog';
import styles from './page.module.css';

const TOPICS = ['Python', 'React', 'Java', 'Design', 'Marketing', 'Business', 'JavaScript', 'Data Science', 'AI', 'Excel', 'PHP', 'Web', 'Microsoft', 'SEO', 'SQL'];
const PAGE_SIZE = 12;

export function ExploreCourses({ courses }: { courses: Course[] | null }) {
    const [query, setQuery] = useState('');
    const [limit, setLimit] = useState(PAGE_SIZE);
    const term = query.toLowerCase().trim();
    const searched = term.length > 0;
    const results = (courses || []).filter(course => course.title.toLowerCase().includes(term));
    const categories = TOPICS.filter(topic =>
        courses?.some(course => course.title.toLowerCase().includes(topic.toLowerCase()))
    ).slice(0, 8);

    function handleChange(text: string) {
        setQuery(text);
        setLimit(PAGE_SIZE);
    }

    return (
        <div className={styles.page}>
            <div className="container">
                <div className={styles.header}>
                    <h1>Explore Courses</h1>
                    <p className={styles.subtitle}>Search active Udemy offers. Confirm the price is zero before enrolling.</p>
                </div>

                {/* Search Bar */}
                <div className={styles.searchWrapper}>
                    <Search size={20} className={styles.searchIcon} />
                    <input
                        aria-label="Search courses"
                        type="text"
                        className={styles.searchInput}
                        placeholder="Search courses (e.g., Python, React, Marketing)..."
                        value={query}
                        onChange={(e) => handleChange(e.target.value)}
                    />
                    {query && (
                        <button aria-label="Clear search" className={styles.clearBtn} onClick={() => handleChange('')}>
                            <X size={18} />
                        </button>
                    )}
                </div>

                {/* Categories */}
                {!searched && categories.length > 0 && (
                    <div className={styles.categories}>
                        <h3 className={styles.categoriesTitle}>Browse by topic</h3>
                        <div className={styles.pills}>
                            {categories.map((cat) => (
                                <button
                                    key={cat}
                                    className="pill"
                                    onClick={() => handleChange(cat)}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {!courses?.length ? <FeedMessage failed={!courses} /> : (
                    <>
                        <p className={styles.resultCount} role="status">
                            {searched
                                ? <>{results.length} result{results.length !== 1 ? 's' : ''} for &ldquo;{query.trim()}&rdquo;</>
                                : <>Showing {Math.min(limit, results.length)} of {results.length} courses · Newest first</>}
                        </p>
                        <CourseGrid courses={results.slice(0, limit)} />
                        {limit < results.length && (
                            <div style={{ textAlign: 'center', margin: '32px 0' }}>
                                <button className="btn btn-primary" onClick={() => setLimit(value => value + PAGE_SIZE)}>
                                    Load more courses
                                </button>
                            </div>
                        )}
                        {!results.length && (
                            <div className={styles.empty}>
                                <h3>No matching courses</h3>
                                <button className="btn btn-primary" onClick={() => handleChange('')}>Show all courses</button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
