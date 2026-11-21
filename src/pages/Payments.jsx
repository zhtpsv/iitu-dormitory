import React, { useState } from "react";

// Demo prices only. Replace with approved dormitory fees and matching Stripe links.
const plans = [
  { id: "month", title: "Monthly accommodation", amount: 30000, description: "Dormitory accommodation — 1 month" },
  { id: "term", title: "Annual accommodation", amount: 300000, description: "Dormitory accommodation — 12 months" },
];
const money = (amount) => `${new Intl.NumberFormat("en-US").format(amount)} ₸`;

export default function Payments() {
  const [selected, setSelected] = useState("month");
  const [message, setMessage] = useState("");
  const chosen = plans.find((plan) => plan.id === selected);
  const links = {
    month: import.meta.env.VITE_STRIPE_LINK_MONTH,
    term: import.meta.env.VITE_STRIPE_LINK_TERM,
  };
  const pay = () => {
    const link = links[selected];
    if (!link || !/^https:\/\/(buy\.stripe\.com|checkout\.stripe\.com)\//.test(link)) {
      setMessage("Payment is temporarily unavailable. Please contact the dormitory administrator.");
      return;
    }
    window.open(link, "_blank", "noopener,noreferrer");
    setMessage("Stripe checkout opened in a new tab. Complete your payment there.");
  };
  return <div className="feature-page">
    <div className="feature-heading"><div><div className="eyebrow">STUDENT SERVICES</div><h1>Dormitory payments</h1><p>Choose your accommodation period and continue to payment.</p></div></div>
    <div className="feature-grid">
      <section className="feature-card"><div className="feature-icon">₸</div><h2>Accommodation plans</h2><p>Select a payment period.</p><div className="plan-list">{plans.map(plan => <label className={`plan-item ${selected === plan.id ? "selected" : ""}`} key={plan.id}><input type="radio" name="accommodation-plan" checked={selected === plan.id} onChange={() => { setSelected(plan.id); setMessage(""); }}/><span><strong>{plan.title}</strong><small>{plan.description}</small></span><b>{money(plan.amount)}</b></label>)}</div><button type="button" className="feature-btn" onClick={pay}>Proceed to payment ↗</button>{message && <div className="feature-result" role="status">{message}</div>}</section>
      <section className="feature-card"><div className="feature-icon">✓</div><h2>Payment summary</h2><div className="summary-line"><span>Accommodation</span><strong>{chosen.title}</strong></div><div className="summary-line"><span>Amount</span><strong>{money(chosen.amount)}</strong></div><div className="summary-line"><span>Payment provider</span><strong>Stripe</strong></div><div className="info-strip">The amount shown is a demonstration price, not an official university tariff. The final amount is displayed on the Stripe checkout page.</div></section>
    </div>
  </div>;
}
