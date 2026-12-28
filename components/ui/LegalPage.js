import PageHeader from './PageHeader';
import { SITE } from '@/lib/config';

export default function LegalPage({ title, intro, sections }) {
  return (
    <div className="container container--narrow">
      <PageHeader title={title} />
      <article className="card legal">
        <p className="muted">Last updated: {SITE.lastUpdated}</p>
        <p>{intro}</p>
        {sections.map((s, i) => (
          <section key={s.title}>
            <h2>
              {i + 1}. {s.title}
            </h2>
            {s.body.map((para) => (
              <p key={para}>{para}</p>
            ))}
            {s.list && (
              <ul>
                {s.list.map((li) => (
                  <li key={li}>{li}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </article>
    </div>
  );
}
