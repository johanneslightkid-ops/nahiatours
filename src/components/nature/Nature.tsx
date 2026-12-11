import React, { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { useMediaQuery } from '../../lib/useMediaQuery';

/**
 * The living layer that sits around the copy: leaves that lean in from the
 * edges and drift with the scroll, fish crossing the water bands, birds
 * crossing the sky, bubbles rising from the reef.
 *
 * Two budgets keep it honest on a phone:
 *   • every continuous loop is a CSS animation on `transform` — the
 *     compositor runs it without waking the main thread;
 *   • framer-motion is used where something has to react — to the scroll, to
 *     the pointer, to entering the viewport — and on a phone (coarse pointer)
 *     the counts drop and the pointer-driven pieces are not mounted at all.
 */

/** Small screens get fewer decorative layers. */
export const useLiteNature = () => useMediaQuery('(max-width: 767px), (pointer: coarse)');

/* ── Parallax ──────────────────────────────────────────────────────────── */

interface ParallaxProps {
  /** Pixels of travel across the element's pass through the viewport. */
  distance?: number;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
  rotate?: number;
}

export const Parallax: React.FC<ParallaxProps> = ({ distance = 80, className = '', style, children, rotate = 0 }) => {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [distance, -distance]);
  const r = useTransform(scrollYProgress, [0, 1], [-rotate, rotate]);

  return (
    <motion.div ref={ref} className={className} style={reduced ? style : { ...style, y, rotate: r }}>
      {children}
    </motion.div>
  );
};

/* ── Reveal ────────────────────────────────────────────────────────────── */

export const Reveal: React.FC<{
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}> = ({ children, className = '', delay = 0, y = 28 }) => (
  <motion.div
    className={className}
    initial={{ opacity: 0, y }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.25 }}
    transition={{ duration: 0.8, delay, ease: [0.16, 1, 0.3, 1] }}
  >
    {children}
  </motion.div>
);

/* ── Leaf canopy ───────────────────────────────────────────────────────── */

/*
 * The decorative layers — leaves, fish, birds, bubbles, the hummingbird that
 * followed the pointer — belong to the painted design this site no longer
 * wears. Their names remain so the pages that place them still compile; each
 * renders nothing.
 */
type CanopyVariant = string;
export const LeafCanopy: React.FC<{ variant?: CanopyVariant; className?: string }> = () => null;
export const SwimmingSchool: React.FC<{ className?: string; opacity?: number }> = () => null;
export const GlidingBirds: React.FC<{ className?: string; tone?: string; count?: number }> = () => null;
export const RisingBubbles: React.FC<{ className?: string; columns?: number }> = () => null;
export const PointerHummingbird: React.FC<{ boundsRef: React.RefObject<HTMLElement> }> = () => null;
