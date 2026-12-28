'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import SkButton from '@/components/sakuga/SkButton';
import SkInput from '@/components/sakuga/SkInput';
import { DiamondIcon } from '@/components/icons';
import { useRequireAuth } from '@/context/auth';
import { formatDate, money } from '@/lib/format';
import * as ordersService from '@/lib/services/orders';

const STATUS_LABEL = {
  successful: 'Paid',
  pending: 'Awaiting payment',
  failed: 'Payment failed',
  cancelled: 'Cancelled',
};

export default function OrdersView() {
  const router = useRouter();
  const { user } = useRequireAuth();
  const [orders, setOrders] = useState(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) ordersService.list().then(setOrders).catch(() => setError('Could not load your orders.'));
  }, [user]);

  const visible = useMemo(() => {
    if (!orders) return [];
    const q = query.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (order) => order.id.toLowerCase().includes(q) || order.items.some((item) => item.name.toLowerCase().includes(q)),
    );
  }, [orders, query]);

  return (
    <div className="container container--narrow orders-page">
      <header className="orders-heading">
        <div>
          <p className="profile-eyebrow">YOUR KIRAVAULT ACTIVITY</p>
          <h1>Orders</h1>
          <p className="muted">A clear record of every top-up you have placed.</p>
        </div>
        <span className="orders-heading__count">{orders?.length ?? '–'}<small>orders</small></span>
      </header>

      <div className="orders-toolbar">
        <SkInput type="search" placeholder="Search order number or item" onValueChange={setQuery} />
        <SkButton onClick={() => router.push('/')}>Shop again</SkButton>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      {!orders && !error && <p className="muted">Loading your orders…</p>}
      {orders && visible.length === 0 && (
        <div className="orders-empty">
          <span className="orders-empty__mark" aria-hidden="true">KV</span>
          <h2>{orders.length === 0 ? 'Your order history starts here' : 'No matching orders'}</h2>
          <p className="muted">{orders.length === 0 ? 'Your completed and pending top-ups will be collected here.' : 'Try a different order number or item name.'}</p>
          {orders.length === 0 && <SkButton onClick={() => router.push('/')}>Explore top-ups</SkButton>}
        </div>
      )}

      <div className="orders-list">
        {visible.map((order) => {
          const status = order.paymentStatus || 'successful';
          return (
            <article key={order.id} className="orders-card">
              <header className="orders-card__header">
                <div>
                  <small>ORDER REFERENCE</small>
                  <strong className="orders-card__id">{order.id}</strong>
                </div>
                <span className={`orders-status orders-status--${status}`}>{STATUS_LABEL[status] || status}</span>
              </header>

              <div className="orders-card__item">
                <span className="orders-card__icon"><DiamondIcon size={34} /></span>
                <div>
                  <strong>{order.items.map((item) => `${item.name}${item.quantity > 1 ? ` ×${item.quantity}` : ''}`).join(', ')}</strong>
                  <small>
                    {order.items.map((item) => `Player ${item.playerId}${item.zoneId ? ` · Zone ${item.zoneId}` : ''}`).join(' / ')}
                  </small>
                </div>
              </div>

              <footer className="orders-card__footer">
                <div className="orders-card__facts">
                  <span><small>PLACED</small><strong>{formatDate(order.date)}</strong></span>
                  <span>
                    <small>{status === 'pending' ? 'AMOUNT DUE' : 'PAID'}</small>
                    <strong>{money(order.paid ?? order.total)}</strong>
                  </span>
                </div>
                <div className="orders-card__actions">
                  <SkButton variant="secondary" onClick={() => router.push(`/orders/${order.id}`)}>Track order</SkButton>
                  <SkButton onClick={() => router.push(`/?product=${order.items[0].productId}#checkout`)}>Buy again</SkButton>
                </div>
              </footer>
            </article>
          );
        })}
      </div>
    </div>
  );
}
