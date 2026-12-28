import { DiamondIcon } from '@/components/icons';
import { money } from '@/lib/format';
import SkButton from '@/components/sakuga/SkButton';

const GROUPS = [
  { kind: 'diamonds', title: 'Diamonds' },
  { kind: 'pass', title: 'Passes' },
];

export default function ProductPicker({ products, value, onChange }) {
  if (products.length === 0) return <p className="muted">Loading products…</p>;

  return GROUPS.map(({ kind, title }) => {
    const list = products.filter((p) => p.kind === kind);
    if (list.length === 0) return null;
    return (
      <div key={kind} className="picker__group">
        <h3 className="picker__title">{title}</h3>
        <div className="picker__grid" role="radiogroup" aria-label={title}>
          {list.map((p) => (
            <SkButton
              variant="secondary"
              key={p.id}
              type="button"
              role="radio"
              aria-checked={value === p.id}
              disabled={!p.inStock}
              className={`pick ${value === p.id ? 'is-on' : ''}`}
              onClick={() => onChange(p.id)}
            >
              <DiamondIcon size={34} />
              <span className="pick__name">{p.name}</span>
              <span className="pick__price">{p.inStock ? money(p.price) : 'Out of stock'}</span>
            </SkButton>
          ))}
        </div>
      </div>
    );
  });
}