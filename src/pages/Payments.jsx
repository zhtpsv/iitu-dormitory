
import React, { useEffect, useState } from "react";
import { api } from "../services/api.js";
import { downloadReceipt } from "../services/paymentReceipt.js";

const plans = [
  {
    id: "month",
    title: "Monthly accommodation",
    amount: 30000,
    description: "Dormitory accommodation — 1 month"
  },
  {
    id: "term",
    title: "Annual accommodation",
    amount: 300000,
    description: "Dormitory accommodation — 12 months"
  }
];

const money = (amount) =>
  `${new Intl.NumberFormat("en-US").format(amount)} ₸`;

const statusColors = {
  Paid: "#15803d",
  Pending: "#b45309",
  Cancelled: "#64748b",
  Failed: "#dc2626"
};

export default function Payments({ role = "student" }) {
  const [selected, setSelected] = useState("month");
  const [payments, setPayments] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);

  const isAdmin = role === "admin";

  const chosen = plans.find(
    (plan) => plan.id === selected
  );

  const loadPayments = async () => {
    try {
      const data = await api("/payments");
      setPayments(data);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayments();
  }, []);

  const pay = async () => {
    setPaying(true);
    setMessage("");

    try {
      const data = await api("/payments/checkout", {
        method: "POST",
        body: { plan: selected }
      });

      const url = new URL(data.url);

      if (
        url.protocol !== "https:" ||
        url.hostname !== "checkout.stripe.com"
      ) {
        throw new Error("Invalid checkout URL");
      }

      window.location.assign(url.href);
    } catch (error) {
      setMessage(error.message);
      setPaying(false);
    }
  };

  const totalPaid = payments
    .filter((payment) => payment.status === "Paid")
    .reduce((total, payment) => total + payment.amount, 0);

  return (
    <div className="feature-page">
      <div className="feature-heading">
        <div>
          <div className="eyebrow">
            {isAdmin ? "ADMINISTRATION" : "STUDENT SERVICES"}
          </div>

          <h1>Dormitory payments</h1>

          <p>
            {isAdmin
              ? "Monitor student payment transactions."
              : "Manage accommodation payments and receipts."}
          </p>
        </div>
      </div>

      {!isAdmin && (
        <div className="feature-grid">
          <section className="feature-card">
            <div className="feature-icon">₸</div>

            <h2>Accommodation plans</h2>
            <p>Select your payment period.</p>

            <div className="plan-list">
              {plans.map((plan) => (
                <label
                  className={`plan-item ${
                    selected === plan.id ? "selected" : ""
                  }`}
                  key={plan.id}
                >
                  <input
                    type="radio"
                    name="accommodation-plan"
                    checked={selected === plan.id}
                    disabled={paying}
                    onChange={() => {
                      setSelected(plan.id);
                      setMessage("");
                    }}
                  />

                  <span>
                    <strong>{plan.title}</strong>
                    <small>{plan.description}</small>
                  </span>

                  <b>{money(plan.amount)}</b>
                </label>
              ))}
            </div>

            <button
              className="feature-btn"
              disabled={paying}
              onClick={pay}
            >
              {paying
                ? "Opening Stripe..."
                : "Proceed to payment ↗"}
            </button>
          </section>

          <section className="feature-card">
            <div className="feature-icon">✓</div>
            <h2>Payment summary</h2>

            <div className="summary-line">
              <span>Accommodation</span>
              <strong>{chosen.title}</strong>
            </div>

            <div className="summary-line">
              <span>Amount</span>
              <strong>{money(chosen.amount)}</strong>
            </div>

            <div className="summary-line">
              <span>Payment provider</span>
              <strong>Stripe</strong>
            </div>

            <div className="summary-line">
              <span>Payment mode</span>
              <strong>Test mode</strong>
            </div>

            <div className="info-strip">
              Demonstration prices only.
              No real money will be charged.
            </div>
          </section>
        </div>
      )}

      {message && (
        <div className="feature-result" role="alert">
          {message}
        </div>
      )}

      <section
        className="feature-card"
        style={{ marginTop: 24 }}
      >
        <div className="feature-icon">₸</div>

        <h2>
          {isAdmin ? "Student transactions" : "Payment history"}
        </h2>

        <div className="summary-line">
          <span>Total paid (latest 100 records)</span>
          <strong>{money(totalPaid)}</strong>
        </div>

        <button
          className="feature-btn"
          onClick={loadPayments}
        >
          Refresh history
        </button>

        {loading ? (
          <p>Loading payments...</p>
        ) : payments.length === 0 ? (
          <p>No payment transactions yet.</p>
        ) : (
          <div style={{ overflowX: "auto", marginTop: 20 }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                textAlign: "left"
              }}
            >
              <thead>
                <tr>
                  {[
                    ...(isAdmin ? ["Student"] : []),
                    "Plan",
                    "Amount",
                    "Date",
                    "Status",
                    "Receipt"
                  ].map((heading) => (
                    <th
                      key={heading}
                      style={{
                        padding: 14,
                        borderBottom: "1px solid #e2e8f0"
                      }}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {payments.map((payment) => (
                  <tr key={payment._id}>
                    {isAdmin && (
                      <td style={{ padding: 14 }}>
                        {payment.owner?.fullName || "Unknown"}
                      </td>
                    )}

                    <td style={{ padding: 14 }}>
                      {payment.title}
                    </td>

                    <td style={{ padding: 14 }}>
                      {money(payment.amount)}
                    </td>

                    <td style={{ padding: 14 }}>
                      {new Date(
                        payment.paidAt || payment.createdAt
                      ).toLocaleDateString("en-GB")}
                    </td>

                    <td style={{ padding: 14 }}>
                      <strong
                        style={{
                          color: statusColors[payment.status]
                        }}
                      >
                        {payment.status}
                      </strong>
                    </td>

                    <td style={{ padding: 14 }}>
                      {payment.status === "Paid" ? (
                        <button
                          type="button"
                          onClick={() =>
                            downloadReceipt(payment)
                          }
                          style={{
                            cursor: "pointer",
                            color: "#2563eb",
                            background: "transparent",
                            border: 0
                          }}
                        >
                          Download PDF
                        </button>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
