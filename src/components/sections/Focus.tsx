import { FOCUS_PILLARS } from '../../data/portfolio';
import { Reveal } from '../animations/Reveal';

export function Focus() {
  return (
    <section id="focus" className="section" aria-labelledby="focus-heading">
      <div className="container">
        <Reveal>
          <div className="section-header interactive-layer">
            <span className="section-index">02</span>
            <h2 id="focus-heading" className="section-title">
              Core Focus
            </h2>
            <p className="section-subtitle">
              Systems-level thinking across data protection, reliability engineering, and developer-friendly execution.
            </p>
          </div>
        </Reveal>

        <Reveal delay={0.08} className="interactive-layer">
          <div className="pillars-list">
            {FOCUS_PILLARS.map((pillar) => (
              <article key={pillar.index} className="pillar-cell">
                <div className="pillar-header">
                  <span className="pillar-num">{pillar.index}</span>
                </div>
                <h3 className="pillar-title">{pillar.title}</h3>
                <p className="pillar-desc">{pillar.description}</p>
                <ul className="pillar-tags" aria-label={`${pillar.title} topics`}>
                  {pillar.capabilities.map((cap) => (
                    <li key={cap}>{cap}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
