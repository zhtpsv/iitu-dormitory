
import express from "express";
import Stripe from "stripe";
import Payment from "../models/Payment.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

const plans = {
  month: {
    title: "Monthly accommodation",
    amount: 30000
  },
  term: {
    title: "Annual accommodation",
    amount: 300000
  }
};

function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;

  if (!key || !key.startsWith("sk_test_")) {
    throw new Error("Stripe test secret key is missing");
  }

  return new Stripe(key);
}

function studentOnly(req, res, next) {
  if (req.user.role !== "student") {
    return res.status(403).json({
      message: "Student access required"
    });
  }

  next();
}

// Verify and synchronize a payment with Stripe.
async function synchronizePayment(session) {
  const payment = await Payment.findOne({
    stripeSessionId: session.id
  });

  if (!payment) return null;

  if (
    session.metadata?.paymentId !== String(payment._id) ||
    session.metadata?.userId !== String(payment.owner) ||
    session.amount_total !== payment.amount * 100 ||
    session.currency !== payment.currency ||
    session.livemode !== false ||
    session.mode !== "payment"
  ) {
    throw new Error("Payment verification failed");
  }

  if (session.payment_status === "paid") {
    await Payment.updateOne(
      {
        _id: payment._id,
        status: { $ne: "Paid" }
      },
      {
        $set: {
          status: "Paid",
          stripePaymentIntentId:
            typeof session.payment_intent === "string"
              ? session.payment_intent
              : "",
          paidAt: new Date()
        }
      }
    );
  } else if (session.status === "expired") {
    await Payment.updateOne(
      {
        _id: payment._id,
        status: "Pending"
      },
      {
        $set: { status: "Cancelled" }
      }
    );
  }

  return Payment.findById(payment._id);
}

// Stripe webhook.
export async function stripeWebhook(req, res) {
  let event;

  try {
    const stripe = getStripe();

    event = stripe.webhooks.constructEvent(
      req.body,
      req.headers["stripe-signature"],
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (error) {
    console.error("Stripe signature error:", error.message);

    return res.status(400).send("Invalid webhook signature");
  }

  try {
    const supportedEvents = [
      "checkout.session.completed",
      "checkout.session.async_payment_succeeded",
      "checkout.session.async_payment_failed",
      "checkout.session.expired"
    ];

    if (supportedEvents.includes(event.type)) {
      const stripe = getStripe();

      const session = await stripe.checkout.sessions.retrieve(
        event.data.object.id
      );

      const payment = await synchronizePayment(session);

      if (
        payment &&
        event.type === "checkout.session.async_payment_failed"
      ) {
        await Payment.updateOne(
          {
            _id: payment._id,
            status: "Pending"
          },
          {
            $set: { status: "Failed" }
          }
        );
      }
    }

    res.json({ received: true });
  } catch (error) {
    console.error("Stripe webhook error:", error.message);

    res.status(500).json({
      message: "Webhook processing failed"
    });
  }
}

router.use(protect);

// Create a Stripe Checkout Session.
router.post("/checkout", studentOnly, async (req, res) => {
  let payment;
  let session;

  try {
    const planId = req.body.plan;

    if (!["month", "term"].includes(planId)) {
      return res.status(400).json({
        message: "Invalid payment plan"
      });
    }

    const stripe = getStripe();
    const plan = plans[planId];

    const frontendUrl =
      process.env.FRONTEND_URL || "http://localhost:5173";

    payment = await Payment.create({
      owner: req.user._id,
      plan: planId,
      title: plan.title,
      amount: plan.amount,
      currency: "kzt",
      status: "Pending"
    });

    session = await stripe.checkout.sessions.create(
      {
        mode: "payment",

        allowed_payment_method_types: ["card"],

        customer_email: req.user.email,

        client_reference_id: String(payment._id),

        line_items: [
          {
            price_data: {
              currency: "kzt",

              product_data: {
                name: plan.title,
                description: "IITU Dormitory test payment"
              },

              unit_amount: plan.amount * 100
            },

            quantity: 1
          }
        ],

        metadata: {
          paymentId: String(payment._id),
          userId: String(req.user._id),
          plan: planId
        },

        success_url:
          frontendUrl +
          "/payments/success?session_id={CHECKOUT_SESSION_ID}",

        cancel_url:
          frontendUrl +
          "/payments/cancel?payment_id=" +
          payment._id
      },
      {
        idempotencyKey: String(payment._id)
      }
    );

    payment.stripeSessionId = session.id;
    await payment.save();

    res.json({
      url: session.url,
      paymentId: payment._id
    });
  } catch (error) {
    console.error("Stripe checkout error:", error.message);

    if (payment && !session) {
      await Payment.updateOne(
        { _id: payment._id },
        { $set: { status: "Failed" } }
      ).catch(console.error);
    }

    res.status(500).json({
      message: "Unable to create Stripe checkout"
    });
  }
});

// Verify payment after returning from Stripe.
router.get(
  "/verify/:sessionId",
  studentOnly,
  async (req, res) => {
    try {
      const payment = await Payment.findOne({
        stripeSessionId: req.params.sessionId,
        owner: req.user._id
      });

      if (!payment) {
        return res.status(404).json({
          message: "Payment not found"
        });
      }

      const stripe = getStripe();

      const session = await stripe.checkout.sessions.retrieve(
        payment.stripeSessionId
      );

      const updated = await synchronizePayment(session);

      res.json(updated);
    } catch (error) {
      console.error("Payment verification:", error.message);

      res.status(500).json({
        message: "Unable to verify payment"
      });
    }
  }
);

// Cancel an unfinished checkout.
router.post(
  "/:id/cancel",
  studentOnly,
  async (req, res) => {
    try {
      const payment = await Payment.findOne({
        _id: req.params.id,
        owner: req.user._id
      });

      if (!payment) {
        return res.status(404).json({
          message: "Payment not found"
        });
      }

      if (payment.status !== "Pending") {
        return res.json(payment);
      }

      const stripe = getStripe();

      let session = await stripe.checkout.sessions.retrieve(
        payment.stripeSessionId
      );

      if (session.status === "open") {
        try {
          session = await stripe.checkout.sessions.expire(
            session.id
          );
        } catch {
          session = await stripe.checkout.sessions.retrieve(
            session.id
          );
        }
      }

      const updated = await synchronizePayment(session);

      res.json(updated);
    } catch (error) {
      console.error("Payment cancellation:", error.message);

      res.status(500).json({
        message: "Unable to cancel payment"
      });
    }
  }
);

// Student payment history / administrator payment list.
router.get("/", async (req, res) => {
  try {
    const filter =
      req.user.role === "admin"
        ? {}
        : { owner: req.user._id };

    const payments = await Payment.find(filter)
      .populate("owner", "fullName email")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    res.json(payments);
  } catch (error) {
    res.status(500).json({
      message: "Unable to load payments"
    });
  }
});

export default router;
