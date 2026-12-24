import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowUpRight, Layers } from 'lucide-react';
import { PROFILE } from '../../data/portfolio';

interface HeroProps {
  exploded: boolean;
  onToggleExploded: () => void;
  show3DControls: boolean;
}

export function Hero({ exploded, onToggleExploded, show3DControls }: HeroProps) {
  const prefersReduced = useReducedMotion();

  const containerVariants = {
    hidden: { opacity: prefersReduced ? 1 : 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: prefersReduced ? 0 : 0.1,
        delayChildren: prefersReduced ? 0 : 0.12,
      },
    },
  };

  const itemVariants = {
    hidden: prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: prefersReduced ? 0 : 0.72,
        ease: [0.16, 1, 0.3, 1],
      },
    },
  };

  return (
    <section id="hero" className="hero" aria-label="Introduction">
      <div className="container">
        <div className="hero-grid">
          <motion.div
            className="hero-copy"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            <motion.p className="hero-eyebrow" variants={itemVariants}>
              <span className="hero-eyebrow-rule" aria-hidden="true" />
              <span>{PROFILE.company}</span>
            </motion.p>

            <motion.h1 className="hero-title" variants={itemVariants}>
              {PROFILE.firstName}
              <br />
              {PROFILE.lastName}
            </motion.h1>

            <motion.p className="hero-role" variants={itemVariants}>
              <strong>{PROFILE.role}</strong> — {PROFILE.domain}
            </motion.p>

            <motion.p className="hero-summary" variants={itemVariants}>
              {PROFILE.summary}
            </motion.p>

            <motion.div className="hero-actions" variants={itemVariants}>
              <a href="#experience" className="btn btn-primary">
                <span>View Experience</span>
                <ArrowUpRight size={17} strokeWidth={2} aria-hidden="true" />
              </a>
              <a href="#contact" className="btn btn-secondary">
                Get in Touch
              </a>
            </motion.div>
          </motion.div>

          {show3DControls && (
            <motion.div
              className="hero-scene-controls"
              initial={prefersReduced ? undefined : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.55, ease: [0.16, 1, 0.3, 1] }}
            >
              <span className="scene-hint">Drag background to orbit</span>
              <button
                type="button"
                className={`btn btn-ghost ${exploded ? 'is-active' : ''}`}
                onClick={onToggleExploded}
                aria-pressed={exploded}
              >
                <Layers size={14} strokeWidth={1.8} aria-hidden="true" />
                <span>{exploded ? 'Assemble Shield' : 'Inspect Security Layers'}</span>
              </button>
            </motion.div>
          )}
        </div>
      </div>

      <div className="hero-footer-bar">
        <div className="container hero-footer-inner">
          <a href="#about" className="scroll-cue">
            <ArrowDown size={14} strokeWidth={1.8} aria-hidden="true" />
            <span>Scroll to explore</span>
          </a>
          <span>{PROFILE.location}</span>
        </div>
      </div>
    </section>
  );
}
