import { Router } from "express";
import { AppDataSource } from "../config/data-source.js";
import { Order, OrderStatus } from "../entities/Order.js";
import { User, UserRole } from "../entities/User.js";
import { requireAdmin, requireAuth } from "../middlewares/auth.js";
import { cancelOrder } from "../utils/orders.js";

const router = Router();
router.use(requireAuth, requireAdmin);

// Never send password hashes or codes: only these user fields leave the server
const safeUser = (user: User | null) =>
  user ? { id: user.id, name: user.name, email: user.email } : null;

router.get("/orders", async (req, res) => {
  const status = String(req.query.status ?? "");
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = 10;
  const where = Object.values(OrderStatus).includes(status as OrderStatus)
    ? { status: status as OrderStatus }
    : {};

  const [orders, total] = await AppDataSource.getRepository(Order).findAndCount({
    where,
    relations: { user: true, items: true },
    order: { id: "DESC" },
    skip: (page - 1) * limit,
    take: limit,
  });

  res.json({
    orders: orders.map((order) => ({
      id: order.id,
      totalAmount: order.totalAmount,
      status: order.status,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      createdAt: order.createdAt,
      user: safeUser(order.user),
      itemCount: order.items.length,
    })),
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
});

router.get("/orders/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ message: "Invalid order id" });
    return;
  }

  const order = await AppDataSource.getRepository(Order).findOne({
    where: { id },
    relations: { user: true, items: { product: true } },
  });
  if (!order) {
    res.status(404).json({ message: "Order not found" });
    return;
  }
  res.json({ ...order, user: safeUser(order.user) });
});

router.put("/orders/:id/status", async (req, res) => {
  const id = Number(req.params.id);
  const status = String(req.body.status ?? "") as OrderStatus;
  if (!Number.isInteger(id) || !Object.values(OrderStatus).includes(status)) {
    res.status(400).json({ message: "A valid order id and status are required" });
    return;
  }

  const repo = AppDataSource.getRepository(Order);
  const order = await repo.findOneBy({ id });
  if (!order) {
    res.status(404).json({ message: "Order not found" });
    return;
  }
  if (order.status === OrderStatus.CANCELLED) {
    res.status(400).json({ message: "Cancelled orders cannot be changed" });
    return;
  }

  if (status === OrderStatus.CANCELLED) {
    await AppDataSource.transaction((manager) => cancelOrder(manager, order.id));
  } else {
    order.status = status;
    await repo.save(order);
  }
  res.json({ id: order.id, status });
});

router.get("/customers", async (_req, res) => {
  const users = await AppDataSource.getRepository(User).find({
    where: { role: UserRole.CUSTOMER },
    select: { id: true, name: true, email: true, avatar: true, createdAt: true },
    order: { id: "DESC" },
  });

  const stats = await AppDataSource.getRepository(Order)
    .createQueryBuilder("o")
    .select("o.userId", "userId")
    .addSelect("COUNT(*)", "orderCount")
    .addSelect("COALESCE(SUM(o.totalAmount), 0)", "totalSpent")
    .where("o.status != :cancelled", { cancelled: OrderStatus.CANCELLED })
    .groupBy("o.userId")
    .getRawMany<{ userId: number; orderCount: string; totalSpent: string }>();

  const byUser = new Map(stats.map((row) => [Number(row.userId), row]));

  res.json(
    users.map((user) => ({
      ...user,
      orderCount: Number(byUser.get(user.id)?.orderCount ?? 0),
      totalSpent: Number(byUser.get(user.id)?.totalSpent ?? 0),
    }))
  );
});

export default router;