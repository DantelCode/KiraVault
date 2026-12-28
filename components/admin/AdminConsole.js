'use client';

import { useEffect, useState } from 'react';
import PageHeader from '@/components/ui/PageHeader';
import SkButton from '@/components/sakuga/SkButton';
import { notifyToast } from '@/lib/notifications';
import { money } from '@/lib/format';

const METHODS = [
  ['card', 'Card', 'Paystack'],
  ['bank', 'Bank transfer', 'Paystack'],
  ['wallet', 'Mobile wallet', 'Paystack'],
  ['crypto', 'Crypto', 'NOWPayments'],
];
const STEPS = ['Awaiting payment', 'Payment confirmed', 'Delivery in process', 'Order delivered'];

async function api(url, options) {
  const response = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'The request could not be completed.');
  return result;
}

export default function AdminConsole() {
  const [settings, setSettings] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [promos, setPromos] = useState([]);
  const [draft, setDraft] = useState({ id: '', name: '', kind: 'diamonds', price: '', inStock: true });
  const [promoDraft, setPromoDraft] = useState({ code: '', percent: '', startsAt: '', endsAt: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    const [nextSettings, nextProducts, nextOrders, nextPromos] = await Promise.all([
      api('/api/admin/settings'),
      api('/api/admin/products'),
      api('/api/admin/orders'),
      api('/api/admin/promos'),
    ]);
    setSettings(nextSettings);
    setProducts(nextProducts);
    setOrders(nextOrders);
    setPromos(nextPromos);
  };

  useEffect(() => {
    refresh().catch((e) => setError(e.message));
  }, []);

  const saveSettings = async (patch) => {
    setError('');
    try {
      setSettings(await api('/api/admin/settings', { method: 'PATCH', body: JSON.stringify(patch) }));
      notifyToast('Admin settings updated.');
    } catch (e) {
      setError(e.message);
    }
  };

  const saveProduct = async (product) => {
    setError('');
    try {
      await api(`/api/admin/products/${encodeURIComponent(product.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: product.name, kind: product.kind, price: Number(product.price), inStock: product.inStock }),
      });
      await refresh();
      notifyToast('Product updated.');
    } catch (e) {
      setError(e.message);
    }
  };

  const removeProduct = async (id) => {
    setError('');
    try {
      await api(`/api/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
      await refresh();
      notifyToast('Product soft-removed from the storefront.');
    } catch (e) {
      setError(e.message);
    }
  };

  const addProduct = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/api/admin/products', { method: 'POST', body: JSON.stringify({ ...draft, price: Number(draft.price) }) });
      setDraft({ id: '', name: '', kind: 'diamonds', price: '', inStock: true });
      await refresh();
      notifyToast('Product added.');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const updateOrder = async (order, stepIndex) => {
    setError('');
    try {
      await api(`/api/admin/orders/${encodeURIComponent(order.id)}`, { method: 'PATCH', body: JSON.stringify({ stepIndex: Number(stepIndex) }) });
      await refresh();
      notifyToast('Order progress updated.');
    } catch (e) {
      setError(e.message);
    }
  };

  const addPromo = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const startsAt = new Date(promoDraft.startsAt);
      const endsAt = new Date(promoDraft.endsAt);
      if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
        throw new Error('Choose a valid start and end time for the promo.');
      }
      await api('/api/admin/promos', {
        method: 'POST',
        body: JSON.stringify({
          ...promoDraft,
          percent: Number(promoDraft.percent),
          startsAt: startsAt.toISOString(),
          endsAt: endsAt.toISOString(),
        }),
      });
      setPromoDraft({ code: '', percent: '', startsAt: '', endsAt: '' });
      await refresh();
      notifyToast('Promo code added.');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const setPromoActive = async (promo, active) => {
    setError('');
    try {
      await api(`/api/admin/promos/${encodeURIComponent(promo.code)}`, {
        method: 'PATCH',
        body: JSON.stringify({ active }),
      });
      await refresh();
      notifyToast('Promo code updated.');
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="container admin">
      <PageHeader title="Store administration" />
      <div className="admin__org"><span className="muted">Access is restricted to the Clerk user marked as administrator.</span></div>
      {error && <p className="form-error" role="alert">{error}</p>}

      <section className="card admin__section">
        <h2>Notifications and payments</h2>
        <p className="muted">Gateway credentials are server-only. Configure them in your deployment environment, never here.</p>
        {settings ? (
          <>
            <label className="admin__toggle">
              <span><strong>Order progress emails</strong><small>Transactional order and payment receipts send whenever Resend is configured.</small></span>
              <input
                type="checkbox"
                checked={settings.emailNotifications}
                disabled={!settings.availability.email}
                onChange={(event) => saveSettings({ emailNotifications: event.target.checked })}
              />
            </label>
            {!settings.availability.email && <p className="hint">Set RESEND_API_KEY and RESEND_FROM_EMAIL to enable email notifications.</p>}
            <h3>Payment methods</h3>
            {METHODS.map(([id, label, provider]) => (
              <label className="admin__toggle" key={id}>
                <span><strong>{label}</strong><small>{provider} · {settings.availability.payments[id] ? 'credentials configured' : 'credentials not configured'}</small></span>
                <input
                  type="checkbox"
                  checked={Boolean(settings.payments[id])}
                  disabled={!settings.availability.payments[id]}
                  onChange={(event) => saveSettings({ payments: { [id]: event.target.checked } })}
                />
              </label>
            ))}
          </>
        ) : <p className="muted">Loading configuration…</p>}
      </section>

      <section className="card admin__section">
        <h2>Promo codes</h2>
        <p className="muted">Each code can be redeemed once per customer. Set the validity window in your local time.</p>
        <form className="admin__product-form" onSubmit={addPromo}>
          <label>Code<input required pattern="[A-Za-z0-9][A-Za-z0-9_-]{2,31}" maxLength={32} value={promoDraft.code} onChange={(e) => setPromoDraft({ ...promoDraft, code: e.target.value })} /></label>
          <label>Discount (%)<input required type="number" min="1" max="100" step="1" value={promoDraft.percent} onChange={(e) => setPromoDraft({ ...promoDraft, percent: e.target.value })} /></label>
          <label>Starts at<input required type="datetime-local" value={promoDraft.startsAt} onChange={(e) => setPromoDraft({ ...promoDraft, startsAt: e.target.value })} /></label>
          <label>Ends at<input required type="datetime-local" value={promoDraft.endsAt} onChange={(e) => setPromoDraft({ ...promoDraft, endsAt: e.target.value })} /></label>
          <SkButton type="submit" disabled={busy}>{busy ? 'Adding…' : 'Add promo'}</SkButton>
        </form>
        <div className="admin__list">
          {promos.map((promo) => (
            <label className="admin__toggle" key={promo.code}>
              <span>
                <strong>{promo.code} · {promo.percent}% off</strong>
                <small>
                  {new Date(promo.startsAt).toLocaleString()} – {new Date(promo.endsAt).toLocaleString()}
                  {` · ${promo.redemptionCount || 0} customer${promo.redemptionCount === 1 ? '' : 's'} used`}
                </small>
              </span>
              <input
                type="checkbox"
                checked={Boolean(promo.active)}
                onChange={(event) => setPromoActive(promo, event.target.checked)}
              />
            </label>
          ))}
          {!promos.length && <p className="muted">No promo codes created yet.</p>}
        </div>
      </section>

      <section className="card admin__section">
        <h2>Products</h2>
        <form className="admin__product-form" onSubmit={addProduct}>
          <label>Product ID<input required pattern="[a-z0-9][a-z0-9-]{1,63}" value={draft.id} onChange={(e) => setDraft({ ...draft, id: e.target.value })} /></label>
          <label>Name<input required value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
          <label>Type<select value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value })}><option value="diamonds">Diamonds</option><option value="pass">Pass</option></select></label>
          <label>Price (NGN)<input required type="number" min="1" step="1" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} /></label>
          <SkButton type="submit" disabled={busy}>{busy ? 'Adding…' : 'Add product'}</SkButton>
        </form>
        <div className="admin__list">
          {products.map((product) => (
            <ProductRow key={product.id} product={product} onSave={saveProduct} onRemove={removeProduct} />
          ))}
          {!products.length && <p className="muted">No products available.</p>}
        </div>
      </section>

      <section className="card admin__section">
        <h2>Orders</h2>
        <p className="muted">Payments can only be confirmed by signed provider webhooks. This control updates delivery progress only.</p>
        <div className="admin__list">
          {orders.map((order) => (
            <article key={order.id} className="admin__order">
              <div><strong>{order.id}</strong><small>{order.items?.map((item) => item.name).join(', ')} · {money(order.paid ?? order.total)} · {order.paymentStatus}</small></div>
              <select aria-label={`Progress for order ${order.id}`} value={order.stepIndex} disabled={order.paymentStatus !== 'successful'} onChange={(e) => updateOrder(order, e.target.value)}>
                {STEPS.map((step, index) => <option key={step} value={index} disabled={index > 0 && order.paymentStatus !== 'successful'}>{step}</option>)}
              </select>
            </article>
          ))}
          {!orders.length && <p className="muted">No orders found.</p>}
        </div>
      </section>
    </div>
  );
}

function ProductRow({ product, onSave, onRemove }) {
  const [draft, setDraft] = useState(product);
  useEffect(() => setDraft(product), [product]);
  return (
    <article className="admin__product">
      <input aria-label="Product name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
      <select aria-label="Product type" value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value })}><option value="diamonds">Diamonds</option><option value="pass">Pass</option></select>
      <input aria-label="Price in NGN" type="number" min="1" step="1" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} />
      <label className="admin__stock"><input type="checkbox" checked={Boolean(draft.inStock)} onChange={(e) => setDraft({ ...draft, inStock: e.target.checked })} /> In stock</label>
      <SkButton variant="secondary" onClick={() => onSave(draft)}>Save</SkButton>
      {!product.deletedAt && <button className="danger-link" type="button" onClick={() => onRemove(product.id)}>Remove</button>}
      {product.deletedAt && <small className="muted">Removed</small>}
    </article>
  );
}
