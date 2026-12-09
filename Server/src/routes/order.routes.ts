import { Router } from "express";
import { AppDataSource } from "../config/data-source.js";
import { CartItem } from "../entities/CartItem.js";
import { Order } from "../entities/Order.js";
import { OrderItem } from "../entities/OrderItem.js";
import { Product } from "../entities/Product.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

class CheckoutError extends Error {}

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

export default router;