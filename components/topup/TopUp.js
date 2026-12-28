"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import ProductPicker from "./ProductPicker";
import Step from "@/components/ui/Step";
import Faq from "@/components/ui/Faq";
import BackToTop from "@/components/ui/BackToTop";
import SkButton from "@/components/sakuga/SkButton";
import SkCheckbox from "@/components/sakuga/SkCheckbox";
import SkInput from "@/components/sakuga/SkInput";
import SkToggle from "@/components/sakuga/SkToggle";
import { CoinIcon, DiamondIcon, ShieldIcon } from "@/components/icons";
import { useAuth } from "@/context/auth";
import { usePointsPreference } from "@/context/PointsPreference";
import { POINTS_RULES, USE_MOCK } from "@/lib/config";
import { topupFaq } from "@/lib/content/faq";
import { money } from "@/lib/format";
import { notifyToast } from "@/lib/notifications";
import * as catalog from "@/lib/services/catalog";
import * as ordersService from "@/lib/services/orders";
import * as pointsService from "@/lib/services/points";

const ID_RE = /^\d{5,12}$/;
const ZONE_RE = /^\d{3,6}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RECIPIENT_KEY = "kv-recipient";

export default function TopUp() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, ready } = useAuth();
  const { autoSpend, setAutoSpend, error: autoSpendError } = usePointsPreference();
  const payRef = useRef(null);
  const methodsRef = useRef(null);

  const [products, setProducts] = useState([]);
  const [methods, setMethods] = useState([]);
  const [points, setPoints] = useState(null);

  const [recipient, setRecipient] = useState({ userId: "", zoneId: "" });
  const [saveRecipient, setSaveRecipient] = useState(true);
  const [recipientLoaded, setRecipientLoaded] = useState(false);
  const [productId, setProductId] = useState(null);
  const [method, setMethod] = useState(null);
  const [promoCode, setPromoCode] = useState("");
  const [promo, setPromo] = useState(null);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // ----- load data -----
  useEffect(() => {
    import("@/components/sakuga/tooltip.js").catch((loadError) => {
      console.error("Failed to load the Sakuga tooltip component.", loadError);
    });
    catalog
      .listProducts()
      .then(setProducts)
      .catch((e) => setError(e.message || "Could not load products. Check the server setup."));
    catalog
      .listPaymentMethods()
      .then(setMethods)
      .catch((e) => setError(e.message || "Could not load payment methods. Check the server setup."));
    try {
      const saved = JSON.parse(localStorage.getItem(RECIPIENT_KEY) || "null");
      if (saved)
        setRecipient({
          userId: saved.userId || "",
          zoneId: saved.zoneId || "",
        });
    } catch {}
    setRecipientLoaded(true);
  }, []);

  useEffect(() => {
    if (!user) {
      setPoints(null);
      return;
    }
    setEmail(user.email);
    pointsService
      .summary()
      .then(setPoints)
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    const radios = methodsRef.current?.querySelectorAll('sakuga-button[role="radio"]') || [];
    radios.forEach((radio, index) => {
      const button = radio.shadowRoot?.querySelector("button");
      if (button) button.tabIndex = method === methods[index]?.id || (!method && index === 0) ? 0 : -1;
    });
  }, [methods, method]);

  // ?product=<id> comes from search results and "Buy again".
  useEffect(() => {
    const wanted = params.get("product");
    if (wanted && products.some((p) => p.id === wanted && p.inStock)) {
      setProductId(wanted);
      setPromo(null);
    }
  }, [params, products]);

  // ----- derived totals (display only; the server recalculates) -----
  const product = products.find((p) => p.id === productId) || null;
  const usePoints = autoSpend === true && (points?.balance ?? 0) > 0;
  const totals = useMemo(() => {
    const subtotal = product?.price ?? 0;
    const promoOff = promo?.valid
      ? Math.round((subtotal * promo.percent) / 100)
      : 0;
    const afterPromo = subtotal - promoOff;
    const pointsUsed = usePoints && points
      ? Math.min(points.balance, Math.floor(afterPromo / POINTS_RULES.pointValue))
      : 0;
    const pointsOff = pointsUsed * POINTS_RULES.pointValue;
    return { subtotal, promoOff, pointsOff, total: afterPromo - pointsOff };
  }, [product, promo, usePoints, points]);

  const idOk = ID_RE.test(recipient.userId);
  const zoneOk = ZONE_RE.test(recipient.zoneId);
  const emailOk = EMAIL_RE.test(email);
  const payOk = totals.total === 0 || Boolean(method);

  const problem = !idOk
    ? "Enter a valid User ID (digits only)."
    : !zoneOk
      ? "Enter a valid Zone ID (digits only)."
      : !product
        ? "Choose a bundle."
        : !payOk
          ? "Choose a payment method."
          : !emailOk
            ? "Enter an email address for your receipt."
            : "";

  const handleMethodKeyDown = (event, index) => {
    let nextIndex;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (index + 1) % methods.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (index - 1 + methods.length) % methods.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = methods.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    setMethod(methods[nextIndex].id);
    event.currentTarget.parentElement
      ?.querySelectorAll('[role="radio"]')
      [nextIndex]?.shadowRoot?.querySelector("button")
      ?.focus();
  };

  const applyPromo = async () => {
    if (!product || !promoCode.trim()) return;
    try {
      setPromo(
        await catalog.validatePromo({ code: promoCode, productId: product.id, email }),
      );
    } catch (e) {
      setPromo({ valid: false, percent: 0, message: e.message });
    }
  };

  const submit = async () => {
    if (busy) return;
    if (problem) {
      setError(problem);
      return;
    }
    setError("");
    setBusy(true);
    try {
      if (saveRecipient)
        localStorage.setItem(RECIPIENT_KEY, JSON.stringify(recipient));
      else localStorage.removeItem(RECIPIENT_KEY);
      const order = await ordersService.create({
        productId: product.id,
        recipient,
        paymentMethod: totals.total === 0 ? null : method,
        promoCode: promo?.valid ? promoCode.trim() : null,
        usePoints,
        expectedAmount: totals.total,
        email,
      });
      if (order.pointsUsed > 0 && points) {
        const balance = Math.max(0, points.balance - order.pointsUsed);
        setPoints({
          ...points,
          balance,
          value: balance * POINTS_RULES.pointValue,
        });
      }
      payRef.current?.done?.();
      notifyToast("Order placed successfully.");
      if (order.checkoutUrl) {
        window.location.assign(order.checkoutUrl);
        return;
      }
      router.push(`/orders/${order.id}`);
    } catch (e) {
      setError(e.message || "Something went wrong. Please try again.");
      if (user) {
        pointsService.summary().then(setPoints).catch((refreshError) => {
          console.error("Could not refresh the points balance after checkout failed.", refreshError);
        });
      }
      setBusy(false);
    }
  };

  return (
    <>
      <div className="container">
        <section className="hero card">
          <div className="announce" aria-hidden="true">
            <span>Friendly support 24/7 <span style={{ margin: '0 4px' }}>•</span> No account needed to top up</span>
          </div>
          <div className="hero__art" aria-hidden="true">
            <DiamondIcon size={84} />
          </div>
          <div className="hero__text">
            <h1>Mobile Legends: Bang Bang</h1>
            <p className="hero__badge">
              <ShieldIcon size={16} /> Secure payments
            </p>
            <details className="hero__more">
              <summary>Show more information</summary>
              <p>
                Top up diamonds and passes for Mobile Legends: Bang Bang in a
                few taps. Enter your User ID and Zone ID, choose a bundle and
                pay. Your items are delivered straight to your game account, no
                sign-up required. Sign in if you want to earn points on every
                order.
              </p>
            </details>
          </div>
        </section>

        <div id="checkout" className="topup__grid">
          <div className="topup__steps">
            <Step
              n={1}
              title="Recipient details"
              done={idOk && zoneOk}
              headerAction={
                <sakuga-tooltip
                  text="Open the game and tap your avatar (top-left) to see your User ID and Zone ID."
                  label="How to find your User ID and Zone ID"
                  style={{ marginTop: 0 }}
                />
              }
            >
              {recipientLoaded && (
                <div className="fields">
                  <div
                    style={{
                      display: "flex",
                      width: "100%",
                      gap: "16px"
                    }}
                  >
                    <SkInput
                      label="User ID"
                      placeholder="User ID"
                      inputmode="numeric"
                      autocomplete="off"
                      defaultValue={recipient.userId}
                      onValueChange={(v) =>
                        setRecipient((r) => ({ ...r, userId: v.trim() }))
                      }
                      style={{
                        width: "60%"
                      }}
                    />
                    <SkInput
                      label="Zone ID"
                      placeholder="Zone ID"
                      inputmode="numeric"
                      autocomplete="off"
                      defaultValue={recipient.zoneId}
                      onValueChange={(v) =>
                        setRecipient((r) => ({ ...r, zoneId: v.trim() }))
                      }
                      style={{
                        width: "40%"
                      }}
                    />
                  </div>
                  <span
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      fontSize: "17px",
                      fontWeight: 600
                    }}
                  >
                    <SkCheckbox
                      label="Save details for next time"
                      defaultChecked
                      onCheckedChange={setSaveRecipient}
                    />
                    Save Details
                  </span>
                </div>
              )}
            </Step>

            <Step n={2} title="Select product" done={Boolean(product)}>
              <ProductPicker
                products={products}
                value={productId}
                onChange={(id) => {
                  setProductId(id);
                  setPromo(null);
                }}
              />
            </Step>

            <Step
              n={3}
              title="Select payment method"
              done={Boolean(product) && payOk}
            >
              <div className="pointsbox">
                <div className="pointsbox__head">
                  <span>Unlock discounts, spend points</span>
                  <Link href="/points" className="link">
                    How it works
                  </Link>
                </div>
                <div className="pointsbox__body">
                  <CoinIcon size={38} />
                  {user && points && points.balance > 0 && autoSpend !== null ? (
                    <>
                      <div className="pointsbox__text">
                        <strong>Use my points</strong>
                        <small>
                          {points.balance} pts available ({money(points.value)})
                        </small>
                      </div>
                      <SkToggle
                        label=""
                        checked={autoSpend}
                        onCheckedChange={setAutoSpend}
                      />
                    </>
                  ) : user && points && points.balance > 0 ? (
                    <div className="pointsbox__text">
                      <strong>Loading points preference…</strong>
                    </div>
                  ) : (
                    <div className="pointsbox__text">
                      <strong>
                        {user
                          ? "You have no points yet"
                          : "Sign in to use points"}
                      </strong>
                      <small>
                        {user ? (
                          "Earn points by completing purchases."
                        ) : (
                          <>
                            <Link href="/signin" className="link">
                              Sign in
                            </Link>{" "}
                            to earn points on this order.
                          </>
                        )}
                      </small>
                    </div>
                  )}
                </div>
                {autoSpendError && <p className="form-error" role="alert">{autoSpendError}</p>}
              </div>

              {totals.total === 0 && product ? (
                <p className="hint">
                  Your points cover this whole order. Nothing left to pay.
                </p>
              ) : (
                <div
                  className="methods"
                  ref={methodsRef}
                  role="radiogroup"
                  aria-label="Payment method"
                >
                  {methods.map((m, index) => (
                    <SkButton
                      variant="secondary"
                      key={m.id}
                      type="button"
                      role="radio"
                      aria-checked={method === m.id}
                      className={`method ${method === m.id ? "is-on" : ""}`}
                      onClick={() => setMethod(m.id)}
                      onKeyDown={(event) => handleMethodKeyDown(event, index)}
                    >
                      <span className="method__radio" aria-hidden="true" />
                      <span className="method__info">
                        <strong>{m.label}</strong>
                        {/* <small>{m.hint}</small> */}
                      </span>
                    </SkButton>
                  ))}
                  {/*
                  {!methods.length && (
                    <p className="hint">
                      No payment methods are enabled yet. Configure provider credentials and enable a method in Store administration.
                    </p>
                  )}
                  */}
                </div>
              )}
              {/* {USE_MOCK && (
                <p className="hint" role="status">
                  Demo mode is active. No Paystack payment page will open; set NEXT_PUBLIC_USE_MOCK=false and configure Paystack for real payments.
                </p>
              )} */}
            </Step>

            <Step
              n={4}
              title="Promo code"
              optional
              done={Boolean(promo?.valid)}
            >
              {product ? (
                <>
                  <div className="promo" style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                    <SkInput
                      placeholder="Enter code"
                      autocomplete="off"
                      onValueChange={(v) => {
                        setPromoCode(v);
                        setPromo(null);
                      }}
                      onEnter={applyPromo}
                    />
                    <SkButton variant="secondary" onClick={applyPromo}>
                      Apply
                    </SkButton>
                  </div>
                  {promo && (
                    <p
                      className={
                        promo.valid ? "hint hint--ok" : "hint hint--bad"
                      }
                      role="status"
                    >
                      {promo.message}
                    </p>
                  )}
                </>
              ) : (
                <p className="hint">Select a bundle to enter a code.</p>
              )}
            </Step>

            <Step n={5} title="Contact details" done={emailOk}>
              {ready && (
                <SkInput
                  key={user?.id ?? "guest"}
                  label="Email"
                  placeholder="Email for your receipt"
                  type="email"
                  autocomplete="email"
                  defaultValue={email}
                  onValueChange={setEmail}
                />
              )}
            </Step>
          </div>

          <aside className="summary card" aria-label="Order summary">
            <h2>Order summary</h2>
            {product ? (
              <>
                <div className="summary__item">
                  <DiamondIcon size={40} />
                  <div>
                    <strong>{product.name}</strong>
                    <small>Mobile Legends: Bang Bang</small>
                  </div>
                </div>
                <dl className="summary__lines">
                  <div>
                    <dt>Subtotal</dt>
                    <dd>{money(totals.subtotal)}</dd>
                  </div>
                  {totals.promoOff > 0 && (
                    <div className="is-good">
                      <dt>Promo code</dt>
                      <dd>-{money(totals.promoOff)}</dd>
                    </div>
                  )}
                  {totals.pointsOff > 0 && (
                    <div className="is-good">
                      <dt>Points</dt>
                      <dd>-{money(totals.pointsOff)}</dd>
                    </div>
                  )}
                  <div className="summary__total">
                    <dt>Total</dt>
                    <dd>{money(totals.total)}</dd>
                  </div>
                </dl>
              </>
            ) : (
              <p className="muted">Pick a bundle to see your total.</p>
            )}
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <SkButton ref={payRef} full onClick={submit} disabled={busy} style={{ width: "100%" }}>
              {busy
                ? "Processing…"
                : totals.total === 0 && product
                  ? "Complete order"
                  : "Pay now"}
            </SkButton>
            {/* <p className="hint">
              By paying you agree to our <Link href="/terms">Terms</Link> and{" "}
              <Link href="/privacy">Privacy Policy</Link>.
            </p> */}
          </aside>
        </div>

        <Faq title="Mobile Legends top-up FAQ" items={topupFaq} />
        <BackToTop />
      </div>
    </>
  );
}
