import { PROFILE } from '../../data/portfolio';
import { Reveal } from '../animations/Reveal';

export function About() {
  return (
    <section id="about" className="section" aria-labelledby="about-heading">
      <div className="container">
        <Reveal>
          <div className="section-header interactive-layer">
            <span className="section-index">01</span>
            <h2 id="about-heading" className="section-title">
              About
            </h2>
          </div>
        </Reveal>

        <div className="about-grid">
          <Reveal delay={0.05} className="interactive-layer">
            <figure>
              <div className="portrait-frame">
                <picture>
                  <source srcSet={PROFILE.portraitWebp} type="image/webp" />
                  <img
                    src={PROFILE.portraitJpg}
                    alt={PROFILE.portraitAlt}
                    width={590}
                    height={737}
                    className="portrait-img"
                    loading="eager"
                    decoding="async"
                  />
                </picture>
              </div>
              <figcaption className="portrait-caption">
                <span>{PROFILE.name}</span>
                <span>{PROFILE.location}</span>
              </figcaption>
            </figure>
          </Reveal>

          <Reveal delay={0.12} className="about-body interactive-layer">
            <p className="about-lead">{PROFILE.aboutLead}</p>

            {PROFILE.aboutBody.map((paragraph, idx) => (
              <p key={idx} className="about-prose">
                {paragraph}
              </p>
            ))}

            <div className="facts-strip">
              {PROFILE.facts.map((fact) => (
                <div key={fact.label}>
                  <span className="fact-label">{fact.label}</span>
                  <div className="fact-value">{fact.value}</div>
                  <span className="fact-sub">{fact.sub}</span>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
