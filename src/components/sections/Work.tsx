import { ArrowUpRight } from 'lucide-react';
import { SELECTED_WORK } from '../../data/portfolio';
import { Reveal } from '../animations/Reveal';

export function Work() {
  return (
    <section id="work" className="section" aria-labelledby="work-heading">
      <div className="container">
        <Reveal>
          <div className="section-header interactive-layer">
            <span className="section-index">04</span>
            <h2 id="work-heading" className="section-title">
              Selected Work &amp; Research
            </h2>
            <p className="section-subtitle">
              Published intellectual property, open-source developer tools, and interactive engineering builds.
            </p>
          </div>
        </Reveal>

        <div className="work-list interactive-layer">
          {SELECTED_WORK.map((project, idx) => (
            <Reveal key={project.id} delay={idx * 0.06}>
              <article className="work-card">
                <div>
                  <div className="work-meta">
                    <span className="work-kind">{project.kind}</span>
                  </div>
                  <h3 className="work-title">{project.title}</h3>
                  <p className="work-desc">{project.description}</p>
                  <ul className="work-stack" aria-label={`${project.title} technologies`}>
                    {project.stack.map((tech) => (
                      <li key={tech}>{tech}</li>
                    ))}
                  </ul>
                </div>

                <div className="work-action">
                  <span className="work-year">{project.year}</span>
                  {project.href && (
                    <a
                      href={project.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="work-link"
                    >
                      <span>{project.linkLabel ?? 'Explore'}</span>
                      <ArrowUpRight size={14} strokeWidth={2} aria-hidden="true" />
                    </a>
                  )}
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
