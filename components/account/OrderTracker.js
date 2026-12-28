'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import PageHeader from '@/components/ui/PageHeader';
import SkButton from '@/components/sakuga/SkButton';
import { useAuth } from '@/context/auth';
import { formatDate, maskEmail, maskId, money } from '@/lib/format';
import * as ordersService from '@/lib/services/orders';

const STEPS = ['Awaiting payment', 'Payment confirmed', 'Delivery in process', 'Order delivered'];
const HEADLINES = ['Waiting for your payment', 'Payment received', 'Delivering your items', 'Your order is complete!'];

// Public tracking page: guests reach it with the order id from the redirect/link.
export default function OrderTracker() {
  const { id } = useParams();
  const { user } = useAuth();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [animateSteps, setAnimateSteps] = useState(false);

  useEffect(() => {
    let active = true;
    let animationTimer;
    setOrder(null);
    setError('');
    setAnimateSteps(false);
    ordersService
      .get(id)
      .then((data) => {
        if (!active) return;
        setOrder(data);
        setAnimateSteps(true);
        animationTimer = setTimeout(() => setAnimateSteps(false), 1000);
      })
      .catch((e) => {
        if (active) setError(e.message || 'We could not find that order.');
      });
    return () => {
      active = false;
      clearTimeout(animationTimer);
    };
  }, [id]);

  useEffect(() => {
    if (!order || (order.paymentStatus !== 'pending' && order.stepIndex >= 3)) return undefined;
    const timer = setInterval(() => {
      ordersService.get(id).then(setOrder).catch(() => {});
    }, 8000);
    return () => clearInterval(timer);
  }, [id, order?.paymentStatus, order?.stepIndex]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="container container--narrow">
      <PageHeader title="Your order" backHref={user ? '/orders' : '/'} />

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {!order && !error && <p className="muted">Loading your order…</p>}

      {order && (
        <article className="card tracker-receipt">
          <header className="tracker-receipt__header">
            <div className="tracker-receipt__identity">
              <span className="tracker-receipt__mark" aria-hidden="true">KV</span>
              <div>
                <span className="tracker-receipt__eyebrow">Order receipt</span>
                <span className="tracker-receipt__number">{order.id}</span>
              </div>
            </div>
            <span className={`pill ${order.paymentStatus === 'successful' ? 'pill--ok' : 'pill--warn'}`}>
              {order.paymentStatus === 'successful'
                ? 'Successful'
                : order.paymentStatus === 'failed' || order.paymentStatus === 'expired'
                  ? 'Failed'
                  : 'Pending'}
            </span>
          </header>

          <section className="tracker-receipt__status" aria-label="Order progress">
            <span className="tracker-receipt__stage">
              Stage {String(Math.min((order.stepIndex ?? 0) + 1, STEPS.length)).padStart(2, '0')} / {String(STEPS.length).padStart(2, '0')}
            </span>
            <h2>{HEADLINES[order.stepIndex] ?? HEADLINES[0]}</h2>
            <p>Your order progress will update here automatically.</p>
            <ol className={`tracker__steps${animateSteps ? ' tracker__steps--intro' : ''}`}>
              {STEPS.map((label, i) => (
                <li
                  key={label}
                  className={i <= order.stepIndex ? 'is-done' : ''}
                  style={{ '--step-index': i }}
                >
                  <span>{label}</span>
                  <i aria-hidden="true" />
                </li>
              ))}
            </ol>
          </section>

          <div className="tracker-receipt__perforation" aria-hidden="true" />

          <section className="tracker-receipt__items" aria-labelledby="receipt-items-title">
            <div className="tracker-receipt__section-title">
              <h3 id="receipt-items-title">Items in this order</h3>
              <span>{order.items.length} {order.items.length === 1 ? 'item' : 'items'}</span>
            </div>
            {order.items.map((item) => (
              <div key={item.productId} className="tracker-receipt__item">
                <div className="tracker-receipt__item-info">
                  <strong>{item.name}</strong>
                  <span>Qty {item.quantity} <span aria-hidden="true">·</span> Player ID {maskId(item.playerId)}</span>
                </div>
                <span className={`pill ${order.stepIndex === 3 ? 'pill--ok' : 'pill--warn'} tracker-receipt__item-status`}>
                  {order.stepIndex === 3 ? 'Delivered' : 'In progress'}
                </span>
              </div>
            ))}
          </section>

          <div className="tracker-receipt__perforation" aria-hidden="true" />

          <section className="tracker-receipt__payment" aria-label="Payment details">
            <dl className="tracker-receipt__facts">
              {order.subtotal > 0 && <div><dt>Subtotal</dt><dd>{money(order.subtotal)}</dd></div>}
              {order.promoDiscount > 0 && <div><dt>Coupon discount</dt><dd>−{money(order.promoDiscount)}</dd></div>}
              {order.pointsDiscount > 0 && <div><dt>Points discount</dt><dd>−{money(order.pointsDiscount)}</dd></div>}
              {order.date && <div><dt>Order date</dt><dd>{formatDate(order.date)}</dd></div>}
              {order.email && <div><dt>Receipt email</dt><dd>{maskEmail(order.email)}</dd></div>}
              <div><dt>Payment method</dt><dd>{order.paymentMethod}</dd></div>
            </dl>
            <div className="tracker-receipt__total">
              <span>Payment amount</span>
              <strong>{money(order.paid)}</strong>
            </div>
          </section>

          <footer className="tracker-receipt__footer">
            <SkButton full onClick={copyLink}>
              {copied ? 'Link copied!' : 'Copy order tracking link'}
            </SkButton>
            <span>Keep this receipt for your records</span>
          </footer>
        </article>
      )}
    </div>
  );
}
