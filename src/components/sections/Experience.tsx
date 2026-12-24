import { EDUCATION, EXPERIENCE } from '../../data/portfolio';
import { Reveal } from '../animations/Reveal';

export function Experience() {
  return (
    <section id="experience" className="section" aria-labelledby="experience-heading">
      <div className="container">
        <Reveal>
          <div className="section-header interactive-layer">
            <span className="section-index">03</span>
            <h2 id="experience-heading" className="section-title">
              Experience
            </h2>
            <p className="section-subtitle">
              Engineering across enterprise cybersecurity, research-backed platforms, and full-stack product delivery.
            </p>
          </div>
        </Reveal>

        <div className="timeline interactive-layer">
          {EXPERIENCE.map((item, idx) => (
            <Reveal key={item.id} delay={idx * 0.06}>
              <article className={`timeline-row ${item.current ? 'is-current' : ''}`}>
                <div className="timeline-meta">
                  <span className="timeline-period">{item.period}</span>
                  <span className="timeline-type">{item.type}</span>
                </div>

                <div className="timeline-content">
                  <h3 className="timeline-role">{item.role}</h3>
                  <p className="timeline-org">{item.organization}</p>
                  <p className="timeline-desc">{item.description}</p>
                  <ul className="timeline-points">
                    {item.highlights.map((pt, pIdx) => (
                      <li key={pIdx}>{pt}</li>
                    ))}
                  </ul>
                </div>
              </article>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.12} className="interactive-layer">
          <div className="education-row">
            <div className="timeline-meta">
              <span className="timeline-period">{EDUCATION.period}</span>
              <span className="timeline-type">Education</span>
            </div>
            <div className="timeline-content">
              <h3 className="timeline-role">{EDUCATION.degree}</h3>
              <p className="timeline-org">{EDUCATION.institution}</p>
              <p className="timeline-desc">{EDUCATION.notes}</p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
