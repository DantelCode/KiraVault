'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import SkInput from '@/components/sakuga/SkInput';
import { DiamondIcon } from '@/components/icons';
import { useLocale } from '@/context/locale';
import { money } from '@/lib/format';
import * as catalog from '@/lib/services/catalog';

// Opens empty (top sellers) and switches to live results as the person types.
export default function SearchPanel({ onClose }) {
  const { t } = useLocale();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    const term = query.trim();
    setLoading(true);
    const id = setTimeout(
      () => {
        (term ? catalog.search(term) : catalog.topSelling())
          .then((rows) => live && setItems(rows))
          .catch(() => live && setItems([]))
          .finally(() => live && setLoading(false));
      },
      term ? 200 : 0,
    );
    return () => {
      live = false;
      clearTimeout(id);
    };
  }, [query]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const pick = (product) => {
    onClose();
    router.push(`/?product=${product.id}#checkout`);
  };

  return (
    <>
      <button type="button" className="scrim is-open scrim--nav" aria-label="Close search" onClick={onClose} />
      <div className="searchpanel">
        <div className="container">
          <SkInput
            autoFocus
            type="search"
            placeholder={t('search.placeholder')}
            onValueChange={setQuery}
            onEnter={() => items[0] && pick(items[0])}
          />
          <p className="searchpanel__label">{query.trim() ? t('search.results') : t('search.top')}</p>
          {loading ? (
            <p className="muted">{t('search.loading')}</p>
          ) : items.length === 0 ? (
            <p className="muted">{t('search.none')}</p>
          ) : (
            <ul className="searchlist">
              {items.map((p) => (
                <li key={p.id}>
                  <button type="button" className="searchlist__item" onClick={() => pick(p)} disabled={!p.inStock}>
                    <DiamondIcon size={32} />
                    <span className="searchlist__text">
                      <small>Mobile Legends: Bang Bang</small>
                      <strong>{p.name}</strong>
                    </span>
                    <span className="searchlist__price">{p.inStock ? money(p.price) : 'Out of stock'}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
