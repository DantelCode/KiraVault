// Zero-JS accordion built on <details>.
export default function Faq({ title, items }) {
  return (
    <section className="faq">
      <h2>{title}</h2>
      <div className="faq__list">
        {items.map((item) => (
          <details key={item.q} className="faq__item">
            <summary>{item.q}</summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
