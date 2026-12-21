'use client';

import { useState, useEffect, useCallback } from 'react';
import styles from './page.module.css';

const SLIDES = [
  { src: '/app-home.jpg', alt: 'SkillLoot Home', label: 'Home' },
  { src: '/app-saved.jpg', alt: 'Saved Deals', label: 'Saved' },
  { src: '/app-explore.jpg', alt: 'Explore Courses', label: 'Explore' },
];

export function PhoneCarousel() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  const advance = useCallback(() => {
    setActive((i) => (i + 1) % SLIDES.length);
  }, []);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(advance, 3000);
    return () => clearInterval(id);
  }, [paused, advance]);

  return (
    <div
      className={styles.appCtaVisual}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className={styles.phoneGlow} />
      <div className={styles.phoneMockup}>
        <div className={styles.phoneNotch} />
        <div className={styles.phoneScreen}>
          <div
            className={styles.phoneCarousel}
            style={{ transform: `translateX(-${active * 100}%)` }}
          >
            {SLIDES.map(slide => (
              <img key={slide.src} src={slide.src} alt={slide.alt} className={styles.phoneSlide} draggable={false} />
            ))}
          </div>
        </div>
      </div>
      <div className={styles.phoneDots}>
        {SLIDES.map((slide, index) => (
          <button key={slide.label} className={[styles.phoneDot, active === index ? styles.phoneDotActive : ''].join(' ')}
            onClick={() => setActive(index)} aria-label={'Show ' + slide.label + ' screen'} aria-pressed={active === index} />
        ))}
      </div>
      <div className={styles.phoneLabels}>
        {SLIDES.map((slide, index) => (
          <span key={slide.label} className={[styles.phoneLabel, active === index ? styles.phoneLabelActive : ''].join(' ')}>{slide.label}</span>
        ))}
      </div>
    </div>
  );
}
