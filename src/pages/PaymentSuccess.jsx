
import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../services/api.js";
import { downloadReceipt } from "../services/paymentReceipt.js";

export default function PaymentSuccess() {
  const [params] = useSearchParams();

  const sessionId = params.get("session_id");

  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const verify = async () => {
    setLoading(true);
    setError("");

    try {
      if (!sessionId) {
        throw new Error("Payment session is missing");
      }

      const data = await api(
        `/payments/verify/${encodeURIComponent(sessionId)}`
      );

      setPayment(data);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    verify();
  }, [sessionId]);

  const paid = payment?.status === "Paid";

  return (
    <div className="feature-page">
      <section
        className="feature-card"
        style={{
          maxWidth: 650,
          margin: "40px auto",
          textAlign: "center",
          padding: 40
        }}
      >
        {loading ? (
          <h2>Verifying your payment...</h2>
        ) : error ? (
          <>
            <h2>Payment verification unavailable</h2>
            <p>{error}</p>

            <button
              className="feature-btn"
              onClick={verify}
            >
              Try again
            </button>
          </>
        ) : paid ? (
          <>
            <div
              style={{
                width: 80,
                height: 80,
                borderRadius: "50%",
                background: "#dcfce7",
                color: "#16a34a",
                fontSize: 42,
                display: "grid",
                placeItems: "center",
                margin: "0 auto 20px"
              }}
            >
              ✓
            </div>

            <h1>Payment Successful!</h1>

            <p>
              Your dormitory payment has been confirmed.
            </p>

            <h1 style={{ color: "#15803d", fontSize: 36 }}>
              {payment.amount.toLocaleString("en-US")} ₸
            </h1>

            <div className="summary-line">
              <span>Accommodation</span>
              <strong>{payment.title}</strong>
            </div>

            <div className="summary-line">
              <span>Payment status</span>
              <strong style={{ color: "#15803d" }}>
                Paid
              </strong>
            </div>

            <div className="summary-line">
              <span>Payment provider</span>
              <strong>Stripe</strong>
            </div>

            <div className="summary-line">
              <span>Payment date</span>
              <strong>
                {new Date(payment.paidAt).toLocaleString()}
              </strong>
            </div>

            <div className="summary-line">
              <span>Transaction type</span>
              <strong>Test payment</strong>
            </div>

            <button
              className="feature-btn"
              onClick={() => downloadReceipt(payment)}
              style={{ marginTop: 20 }}
            >
              Download Receipt ↓
            </button>
          </>
        ) : (
          <>
            <h2>Payment not confirmed</h2>

            <p>
              Current status: {payment?.status || "Unknown"}
            </p>

            <button
              className="feature-btn"
              onClick={verify}
            >
              Check payment status
            </button>
          </>
        )}

        <div style={{ marginTop: 24 }}>
          <Link to="/payments">
            Back to Payments
          </Link>

          <span style={{ margin: "0 12px" }}>·</span>

          <Link to="/">
            Dashboard
          </Link>
        </div>
      </section>
    </div>
  );
}
