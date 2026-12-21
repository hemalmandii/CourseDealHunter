'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchSavedDeals } from '@/lib/api';
import { getDeviceId } from '@/lib/device';
import type { Course } from '@/lib/catalog';
import { CourseCard } from './CourseCard';

export function CourseGrid({ courses }: { courses: Course[] }) {
  const [saved, setSaved] = useState(new Set<string>());
  const router = useRouter();

  useEffect(() => {
    let active = true;
    const sync = async () => {
      const rows = await fetchSavedDeals(getDeviceId());
      if (active && Array.isArray(rows)) setSaved(new Set(rows.map(row => row.id)));
    };
    void sync();
    let checked = Date.now();
    const refresh = () => {
      if (document.hidden || Date.now() - checked < 5 * 60 * 1000) return;
      checked = Date.now();
      router.refresh();
    };
    const timer = window.setInterval(refresh, 5 * 60 * 1000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [router]);

  function update(id: string, enabled: boolean) {
    setSaved(current => {
      const next = new Set(current);
      if (enabled) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  return (
    <div className="grid-deals">
      {courses.map((course, index) => (
        <CourseCard key={course.id} deal={course} index={index}
          initialIsSaved={saved.has(course.id)}
          onToggleSave={value => update(course.id, value)} />
      ))}
    </div>
  );
}

export function FeedMessage({ failed }: { failed: boolean }) {
  const router = useRouter();
  return (
    <div role="status" style={{ textAlign: 'center', padding: '28px 0' }}>
      <h3>{failed ? 'Courses couldn’t load' : 'No active offers right now'}</h3>
      <p style={{ margin: '10px 0 18px' }}>
        {failed ? 'Try again in a moment.' : 'We check for new coupons every six hours.'}
      </p>
      <button className="btn btn-primary" onClick={() => router.refresh()}>Refresh courses</button>
    </div>
  );
}
