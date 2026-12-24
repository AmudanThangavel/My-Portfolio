import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import { PROFILE, SOCIAL_LINKS } from '../../data/portfolio';
import { Reveal } from '../animations/Reveal';

export function Contact() {
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard fallback
      const input = document.createElement('input');
      input.value = PROFILE.email;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <>
      <section id="contact" className="section contact-section" aria-labelledby="contact-heading">
        <div className="container">
          <Reveal>
            <div className="section-header interactive-layer">
              <span className="section-index">05</span>
              <h2 id="contact-heading" className="section-title">
                Contact
              </h2>
            </div>
          </Reveal>

          <Reveal delay={0.08} className="contact-card interactive-layer">
            <p className="contact-headline">
              Always glad to talk security systems, architecture, and interesting engineering problems.
            </p>
            <p className="contact-copy">
              Reach out directly via email or connect across LinkedIn and GitHub.
            </p>

            <div className="contact-email-row">
              <a href={`mailto:${PROFILE.email}`} className="contact-email">
                {PROFILE.email}
              </a>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={handleCopyEmail}
                aria-label="Copy email address"
              >
                {copied ? (
                  <>
                    <Check size={14} strokeWidth={2} aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy size={14} strokeWidth={1.8} aria-hidden="true" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <nav className="social-row" aria-label="Social profiles">
              {SOCIAL_LINKS.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-link"
                >
                  <span>{link.label}</span>
                  <ArrowUpRight size={13} strokeWidth={1.9} aria-hidden="true" />
                </a>
              ))}
            </nav>
          </Reveal>
        </div>
      </section>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span>
            © {new Date().getFullYear()} {PROFILE.name}
          </span>
          <span>
            {PROFILE.role} · {PROFILE.company}
          </span>
        </div>
      </footer>

      <div aria-live="polite" aria-atomic="true">
        <AnimatePresence>
          {copied && (
            <motion.div
              className="copy-toast"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.22 }}
            >
              Email copied to clipboard
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
