import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Navbar } from './components/layout/Navbar';
import { Hero } from './components/sections/Hero';
import { About } from './components/sections/About';
import { Focus } from './components/sections/Focus';
import { Experience } from './components/sections/Experience';
import { Work } from './components/sections/Work';
import { Contact } from './components/sections/Contact';
import { NAV_ITEMS } from './data/portfolio';
import { useDeviceCapabilities } from './hooks/useDeviceCapabilities';
import type { ThemeMode } from './components/three/SecurityLatticeScene';

gsap.registerPlugin(ScrollTrigger);

// Lazy-load heavy WebGL chunk so hero typography paints instantaneously
const SecurityLatticeScene = lazy(() =>
  import('./components/three/SecurityLatticeScene').then((m) => ({
    default: m.SecurityLatticeScene,
  })),
);

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  const attr = document.documentElement.getAttribute('data-theme');
  if (attr === 'light' || attr === 'dark') return attr;
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [exploded, setExploded] = useState(false);
  const [activeSection, setActiveSection] = useState('');
  const scrollProgressRef = useRef(0);
  const { webglSupported, prefersReducedMotion } = useDeviceCapabilities();

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 32,
    restDelta: 0.001,
  });

  // Sync adaptive theme to DOM & localStorage
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('at-theme', theme);
    } catch {
      // Ignore storage restrictions
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0A0D12' : '#F4F5F7');
    }
  }, [theme]);

  // GSAP ScrollTrigger feeds normalized scroll progress directly into 3D scene ref
  useEffect(() => {
    const trigger = ScrollTrigger.create({
      trigger: document.body,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        scrollProgressRef.current = self.progress;
      },
    });
    return () => {
      trigger.kill();
    };
  }, []);

  // Scroll-spy for active navigation underline (clears highlight cleanly at top hero)
  useEffect(() => {
    const onScrollTopCheck = () => {
      if (window.scrollY < window.innerHeight * 0.45) {
        setActiveSection('');
      }
    };
    window.addEventListener('scroll', onScrollTopCheck, { passive: true });

    const observer = new IntersectionObserver(
      (entries) => {
        if (window.scrollY < window.innerHeight * 0.45) {
          setActiveSection('');
          return;
        }
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-32% 0px -50% 0px', threshold: [0.15, 0.4, 0.65] },
    );

    NAV_ITEMS.forEach((item) => {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    });

    return () => {
      window.removeEventListener('scroll', onScrollTopCheck);
      observer.disconnect();
    };
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <div className="app-shell">
      <motion.div
        className="scroll-progress"
        style={{ scaleX: smoothProgress }}
        aria-hidden="true"
      />

      <Suspense
        fallback={
          <div className="css-fallback-stage" aria-hidden="true">
            <div className="css-fallback-ring" />
          </div>
        }
      >
        <SecurityLatticeScene
          theme={theme}
          scrollProgressRef={scrollProgressRef}
          exploded={exploded}
        />
      </Suspense>

      <Navbar
        theme={theme}
        onToggleTheme={toggleTheme}
        activeSection={activeSection}
      />

      <main id="main-content" className="main-content">
        <Hero
          exploded={exploded}
          onToggleExploded={() => setExploded((v) => !v)}
          show3DControls={webglSupported && !prefersReducedMotion}
        />
        <About />
        <Focus />
        <Experience />
        <Work />
        <Contact />
      </main>
    </div>
  );
}

export default App;
