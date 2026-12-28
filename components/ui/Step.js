import { CheckIcon } from '@/components/icons';

export default function Step({ n, title, done, optional, headerAction, children }) {
  return (
    <section className="step card">
      <header className="step__head">
        <span className={`step__num ${done ? 'is-done' : ''}`}>{done ? <CheckIcon size={16} /> : n}</span>
        <h2>
          {title}
          {optional && <small> (optional)</small>}
        </h2>
        {headerAction && <div className="step__action">{headerAction}</div>}
      </header>
      <div className="step__body">{children}</div>
    </section>
  );
}
