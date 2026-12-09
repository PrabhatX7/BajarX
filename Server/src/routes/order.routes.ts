import { Router } from "express";
import { Not } from "typeorm";
import { AppDataSource } from "../config/data-source.js";
import { CartItem } from "../entities/CartItem.js";
import { Order, OrderStatus, PaymentStatus } from "../entities/Order.js";
import { OrderItem } from "../entities/OrderItem.js";
import { Product } from "../entities/Product.js";
import { requireAuth } from "../middlewares/auth.js";
import { getStripe } from "../utils/stripe.js";

const router = Router();
router.use(requireAuth);

class CheckoutError extends Error {}

class OrderError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

// Checkout: turn the cart into an order
router.post("/", async (req, res) => {
  const shippingAddress = String(req.body.shippingAddress ?? "").trim();
  const phone = String(req.body.phone ?? "").trim();

  if (shippingAddress.length < 5 || shippingAddress.length > 255) {
    res.status(400).json({ message: "Please enter a valid shipping address" });
    return;
  }
  if (!/^\+?\d{7,15}$/.test(phone)) {
    res.status(400).json({ message: "Please enter a valid phone number" });
    return;
  }

  const user = req.user!;

  try {
    const order = await AppDataSource.transaction(async (manager) => {
     const cartItems: CartItem[] = await manager
  .getRepository(CartItem)
  .find({
    where: { user: { id: user.id } },
    relations: { product: true },
  }); 
      if (cartItems.length === 0) {
        throw new CheckoutError("Your cart is empty");
      }

      let total = 0;
      const orderItems: OrderItem[] = [];

      for (const item of cartItems) {
        // Take the stock only if enough is left (one atomic step, so nobody can oversell)
        const result = await manager
          .createQueryBuilder()
          .update(Product)
          .set({ stock: () => "stock - :qty" })
          .setParameter("qty", item.quantity)
          .where("id = :id AND stock >= :qty", { id: item.product.id })
          .execute();

        if (result.affected === 0) {
          throw new CheckoutError(`"${item.product.name}" does not have enough stock`);
        }

        total += item.product.price * item.quantity;
        orderItems.push(
          manager.create(OrderItem, {
            product: item.product,
            productName: item.product.name,
            price: item.product.price,
            quantity: item.quantity,
          })
        );
      }

      const newOrder = manager.create(Order, {
        user,
        totalAmount: Math.round(total * 100) / 100,
        shippingAddress,
        phone,
        items: orderItems,
      });
      await manager.save(newOrder);
      await manager.remove(cartItems);
      return newOrder;
    });

    res.status(201).json({ id: order.id, totalAmount: order.totalAmount });
  } catch (err) {
    if (err instanceof CheckoutError) {
      res.status(400).json({ message: err.message });
      return;
    }
    throw err;
  }
});

// My orders, newest first
router.get("/", async (req, res) => {
  const orders = await AppDataSource.getRepository(Order).find({
    where: { user: { id: req.user!.id } },
    relations: { items: { product: true } },
    order: { id: "DESC" },
  });
  res.json(orders);
});

// One of my orders, with its items
router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ message: "Invalid order id" });
    return;
  }

  const order = await AppDataSource.getRepository(Order).findOne({
    where: { id, user: { id: req.user!.id } },
    relations: { items: { product: true } },
  });
  if (!order) {
    res.status(404).json({ message: "Order not found" });
    return;
  }
  res.json(order);
});

// Cancel an unpaid order and give its stock back
router.post("/:id/cancel", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ message: "Invalid order id" });
    return;
  }

  try {
    // If a Stripe checkout was started, make sure it can't be paid after we cancel
    const existing = await AppDataSource.getRepository(Order).findOneBy({
      id,
      user: { id: req.user!.id },
    });
    if (existing?.paymentMethod === "stripe" && existing.paymentRef) {
      try {
        const stripe = getStripe();
        const session = await stripe.checkout.sessions.retrieve(existing.paymentRef);
        if (session.payment_status === "paid") {
          throw new OrderError("Your payment went through. Please open the order to confirm it.");
        }
        if (session.status === "open") {
          await stripe.checkout.sessions.expire(existing.paymentRef);
        }
      } catch (err) {
        if (err instanceof OrderError) throw err;
        console.error("Stripe cancel check failed:", err);
        throw new OrderError("Could not cancel right now. Please try again.", 502);
      }
    }

    await AppDataSource.transaction(async (manager) => {
      const order = await manager.findOne(Order, {
        where: { id, user: { id: req.user!.id } },
        relations: { items: { product: true } },
      });
      if (!order) throw new OrderError("Order not found", 404);

      // One atomic step: only the request that really flips pending -> cancelled gets stock back.
      // (Two quick clicks can no longer give the stock back twice.)
      const claimed = await manager.update(
        Order,
        { id: order.id, status: OrderStatus.PENDING, paymentStatus: Not(PaymentStatus.PAID) },
        { status: OrderStatus.CANCELLED }
      );
      if (!claimed.affected) {
        throw new OrderError("This order can no longer be cancelled");
      }

      for (const item of order.items) {
        if (item.product) {
          await manager.increment(Product, { id: item.product.id }, "stock", item.quantity);
        }
      }
    });
    res.json({ message: "Order cancelled" });
  } catch (err) {
    if (err instanceof OrderError) {
      res.status(err.status).json({ message: err.message });
      return;
    }
    throw err;
  }
});

export default router;