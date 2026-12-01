
import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../services/api.js";

export default function PaymentCancel() {
  const [params] = useSearchParams();
  const paymentId = params.get("payment_id");

  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  const cancel = async () => {
    setLoading(true);

    try {
      const payment = await api(
        `/payments/${encodeURIComponent(paymentId)}/cancel`,
        { method: "POST" }
      );

      setStatus(payment.status);
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="feature-page">
      <section
        className="feature-card"
        style={{
          maxWidth: 600,
          margin: "40px auto",
          padding: 40,
          textAlign: "center"
        }}
      >
        <div
          style={{
            fontSize: 60,
            color: "#b45309"
          }}
        >
          !
        </div>

        <h1>Checkout Interrupted</h1>

        <p>
          You returned before completing the checkout.
        </p>

        {status && (
          <div className="feature-result">
            Payment status: {status}
          </div>
        )}

        {paymentId &&
          !["Cancelled", "Paid", "Failed"].includes(status) && (
            <button
              className="feature-btn"
              onClick={cancel}
              disabled={loading}
            >
              {loading
                ? "Checking payment..."
                : "Cancel this payment"}
            </button>
          )}

        <div style={{ marginTop: 24 }}>
          <Link to="/payments">
            Back to Payments
          </Link>
        </div>
      </section>
    </div>
  );
}
