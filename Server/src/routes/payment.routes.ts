import { Router } from "express";
import { AppDataSource } from "../config/data-source.js";
import { Order, OrderStatus, PaymentStatus } from "../entities/Order.js";
import { requireAuth } from "../middlewares/auth.js";
import { currency, getStripe } from "../utils/stripe.js";

const router = Router();
router.use(requireAuth);

router.post("/stripe/initiate", async (req, res) => {
  const orderId = Number(req.body.orderId);
  if (!Number.isInteger(orderId)) {
    res.status(400).json({ message: "A valid orderId is required" });
    return;
  }

  const repo = AppDataSource.getRepository(Order);
  const order = await repo.findOne({
    where: { id: orderId, user: { id: req.user!.id } },
    relations: { items: true },
  });
  if (!order) {
    res.status(404).json({ message: "Order not found" });
    return;
  }
  if (order.status === OrderStatus.CANCELLED) {
    res.status(400).json({ message: "This order was cancelled" });
    return;
  }
  if (order.paymentStatus === PaymentStatus.PAID) {
    res.status(400).json({ message: "This order is already paid" });
    return;
  }

  const clientUrl = process.env.CLIENT_URL as string;
  try {
    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      line_items: order.items.map((item) => ({
        quantity: item.quantity,
        price_data: {
          currency: currency(),
          unit_amount: Math.round(item.price * 100),
          product_data: { name: item.productName },
        },
      })),
      success_url: `${clientUrl}/payment/stripe?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${clientUrl}/orders/${order.id}`,
      customer_email: req.user!.email,
      client_reference_id: String(order.id),
      metadata: { orderId: String(order.id) },
    });

    if (!session.url) throw new Error("Stripe did not return a payment URL");

    order.paymentMethod = "stripe";
    order.paymentRef = session.id;
    order.paymentStatus = PaymentStatus.UNPAID;
    await repo.save(order);

    res.json({ paymentUrl: session.url });
  } catch (err) {
    console.error("Stripe error:", err);
    res
      .status(502)
      .json({ message: "Could not start the payment. Please try again." });
  }
});

router.post("/stripe/verify", async (req, res) => {
  const sessionId = String(req.body.sessionId ?? "");
  if (!sessionId) {
    res.status(400).json({ message: "sessionId is required" });
    return;
  }

  const repo = AppDataSource.getRepository(Order);
  const order = await repo.findOne({
    where: { paymentRef: sessionId, user: { id: req.user!.id } },
  });
  if (!order) {
    res.status(404).json({ message: "Payment not found" });
    return;
  }
  if (order.paymentStatus === PaymentStatus.PAID) {
    res.json({ status: "paid", orderId: order.id });
    return;
  }

  try {
    const session = await getStripe().checkout.sessions.retrieve(sessionId);
    const expected = Math.round(order.totalAmount * 100);

    const isPaid =
      session.payment_status === "paid" &&
      session.amount_total === expected &&
      session.currency === currency() &&
      session.client_reference_id === String(order.id);

    if (isPaid && order.status === OrderStatus.CANCELLED) {
      // Paid after the order was cancelled (its stock is already back on the shelf): refund it
      try {
        const paymentIntent =
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : session.payment_intent?.id;
        if (paymentIntent) {
          await getStripe().refunds.create({ payment_intent: paymentIntent });
        }
      } catch (err) {
        console.error("Refund failed, refund order", order.id, "by hand in Stripe:", err);
      }
      res
        .status(409)
        .json({ message: "This order was cancelled, so your payment is being refunded." });
      return;
    }

    if (isPaid) {
      order.paymentStatus = PaymentStatus.PAID;
      await repo.save(order);
      res.json({ status: "paid", orderId: order.id });
      return;
    }

    if (session.status === "expired") {
      order.paymentStatus = PaymentStatus.FAILED;
      await repo.save(order);
      res.json({ status: "failed", orderId: order.id });
      return;
    }

    res.json({ status: "pending", orderId: order.id });
  } catch (err) {
    console.error("Stripe verify error:", err);
    res
      .status(502)
      .json({ message: "Could not verify the payment. Please try again." });
  }
});

export default router;
