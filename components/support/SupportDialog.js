'use client';

import { useEffect, useRef, useState } from 'react';
import Modal from '@/components/ui/Modal';
import SkButton from '@/components/sakuga/SkButton';
import SkInput from '@/components/sakuga/SkInput';
import SkTextarea from '@/components/sakuga/SkTextarea';
import { useAuth } from '@/context/auth';
import { SUPPORT_TOPICS } from '@/lib/content/support';
import * as supportService from '@/lib/services/support';

const EMPTY_FORM = {
  name: '',
  email: '',
  topic: '',
  orderId: '',
  gameUserId: '',
  zoneId: '',
  transactionReference: '',
  promoCode: '',
  pageUrl: '',
  message: '',
};

export default function SupportDialog({ open, onClose }) {
  const { user } = useAuth();
  const [values, setValues] = useState(EMPTY_FORM);
  const [initialValues, setInitialValues] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [controlsError, setControlsError] = useState('');
  const [controlsReady, setControlsReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const wasOpen = useRef(false);
  const topic = SUPPORT_TOPICS.find((item) => item.id === values.topic);

  useEffect(() => {
    let active = true;
    import('@/components/sakuga/input.js')
      .then(() => Promise.all(['sakuga-input', 'sakuga-textarea'].map((tag) => customElements.whenDefined(tag))))
      .then(() => {
        if (active) setControlsReady(true);
      })
      .catch((loadError) => {
        if (active) setControlsError(loadError.message || 'Could not load the Sakuga form controls.');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (open && !wasOpen.current) {
      const initial = {
        ...EMPTY_FORM,
        name: user?.name ?? '',
        email: user?.email ?? '',
      };
      setInitialValues(initial);
      setValues(initial);
      setError('');
      setResult(null);
    }
    wasOpen.current = open;
  }, [open, user?.name, user?.email]);

  const update = (key, value) => {
    setValues((current) => ({ ...current, [key]: value }));
    setError('');
  };

  const changeTopic = (nextTopic) => {
    setValues((current) => ({
      ...current,
      topic: nextTopic,
      orderId: '',
      gameUserId: '',
      zoneId: '',
      transactionReference: '',
      promoCode: '',
      pageUrl: '',
    }));
    setError('');
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!topic || submitting || !controlsReady) return;
    if (
      !values.name.trim() ||
      !values.email.trim() ||
      !values.message.trim() ||
      (topic.orderId === 'required' && !values.orderId.trim()) ||
      (topic.gameDetails && (!values.gameUserId.trim() || !values.zoneId.trim()))
    ) {
      setError('Complete all required fields before sending your request.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const payload = {
        name: values.name.trim(),
        email: values.email.trim(),
        topic: topic.id,
        message: values.message.trim(),
      };
      if (topic.orderId !== undefined) payload.orderId = values.orderId.trim();
      if (topic.gameDetails) {
        payload.gameUserId = values.gameUserId.trim();
        payload.zoneId = values.zoneId.trim();
      }
      if (topic.transactionReference) {
        payload.transactionReference = values.transactionReference.trim();
      }
      if (topic.promoCode) payload.promoCode = values.promoCode.trim();
      if (topic.pageUrl) payload.pageUrl = values.pageUrl.trim();

      const response = await supportService.submitRequest(payload);
      if (
        !response ||
        typeof response.ticketId !== 'string' ||
        typeof response.delivered !== 'boolean' ||
        typeof response.saved !== 'boolean'
      ) {
        throw new Error('Support could not confirm the request. Please try again.');
      }
      setResult(response);
    } catch (submitError) {
      setError(submitError.message || 'Could not send your request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Contact support" className="modal modal--support">
      {result ? (
        <div className="support-result" role="status">
          <strong>
            {result.saved
              ? 'Your request has been recorded.'
              : result.delivered
              ? 'Your request was sent to support.'
              : 'Demo mode: your request was not sent to support.'}
          </strong>
          <p>
            {result.saved || result.delivered
              ? 'Keep this reference for follow-up:'
              : 'Connect the support API to deliver requests. This preview did not save your personal details.'}
          </p>
          <code>{result.ticketId}</code>
          <SkButton variant="secondary" onClick={onClose}>
            Close
          </SkButton>
        </div>
      ) : (
        <form className="support-form" onSubmit={submit}>
          <p className="muted">
            Choose the issue that best matches your problem. We only ask for extra details when they help us investigate.
          </p>

          <div className="support-form__grid">
            <label className="support-form__field">
              <span>Name</span>
              <SkInput
                label="Name"
                autoComplete="name"
                maxLength={100}
                required
                defaultValue={initialValues.name}
                onValueChange={(value) => update('name', value)}
              />
            </label>
            <label className="support-form__field">
              <span>Email</span>
              <SkInput
                label="Email"
                autoComplete="email"
                type="email"
                maxLength={254}
                required
                defaultValue={initialValues.email}
                onValueChange={(value) => update('email', value)}
              />
            </label>
          </div>

          <label className="support-form__field">
            <span>What do you need help with?</span>
            <span className="support-form__select">
              <select required value={values.topic} onChange={(event) => changeTopic(event.target.value)}>
                <option value="">Select a problem</option>
                {SUPPORT_TOPICS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </span>
          </label>

          {topic && (
            <div className="support-tip" role="note">
              <strong>To help prevent this issue:</strong> {topic.prevention}
            </div>
          )}

          {topic?.orderId && (
            <label className="support-form__field">
              <span>Order ID {topic.orderId === 'required' ? '(required)' : '(if available)'}</span>
              <SkInput
                label="Order ID"
                autoComplete="off"
                maxLength={100}
                required={topic.orderId === 'required'}
                defaultValue={initialValues.orderId}
                onValueChange={(value) => update('orderId', value)}
              />
            </label>
          )}

          {topic?.gameDetails && (
            <div className="support-form__grid">
              <label className="support-form__field">
                <span>Game User ID</span>
                <SkInput
                  label="Game User ID"
                  autoComplete="off"
                  maxLength={32}
                  required
                  defaultValue={initialValues.gameUserId}
                  onValueChange={(value) => update('gameUserId', value)}
                />
              </label>
              <label className="support-form__field">
                <span>Zone ID</span>
                <SkInput
                  label="Zone ID"
                  autoComplete="off"
                  maxLength={32}
                  required
                  defaultValue={initialValues.zoneId}
                  onValueChange={(value) => update('zoneId', value)}
                />
              </label>
            </div>
          )}

          {topic?.transactionReference && (
            <label className="support-form__field">
              <span>Payment transaction reference (if available)</span>
              <SkInput
                label="Payment transaction reference (if available)"
                autoComplete="off"
                maxLength={100}
                defaultValue={initialValues.transactionReference}
                onValueChange={(value) => update('transactionReference', value)}
              />
            </label>
          )}

          {topic?.promoCode && (
            <label className="support-form__field">
              <span>Promo code</span>
              <SkInput
                label="Promo code"
                autoComplete="off"
                maxLength={80}
                defaultValue={initialValues.promoCode}
                onValueChange={(value) => update('promoCode', value)}
              />
            </label>
          )}

          {topic?.pageUrl && (
            <label className="support-form__field">
              <span>Page URL (optional)</span>
              <SkInput
                label="Page URL (optional)"
                type="url"
                maxLength={2048}
                defaultValue={initialValues.pageUrl}
                onValueChange={(value) => update('pageUrl', value)}
              />
            </label>
          )}

          <label className="support-form__field">
            <span>Describe the problem</span>
            <SkTextarea
              label="Describe the problem"
              maxLength={2000}
              required
              rows={5}
              defaultValue={initialValues.message}
              onValueChange={(value) => update('message', value)}
            />
          </label>

          <p className="support-form__privacy">
            Never include passwords, one-time codes, full card numbers, or security codes.
          </p>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {controlsError && (
            <p className="form-error" role="alert">
              {controlsError}
            </p>
          )}
          <SkButton type="submit" disabled={submitting || !controlsReady}>
            {submitting ? 'Sending…' : controlsReady ? 'Send support request' : 'Loading form…'}
          </SkButton>
        </form>
      )}
    </Modal>
  );
}
