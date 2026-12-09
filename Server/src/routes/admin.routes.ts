import { Router } from "express";
import { AppDataSource } from "../config/data-source.js";
import { Order, OrderStatus, PaymentStatus } from "../entities/Order.js";
import { User, UserRole } from "../entities/User.js";
import { requireAdmin, requireAuth } from "../middlewares/auth.js";
import { cancelOrder } from "../utils/orders.js";
import { Review } from "../entities/Review.js";
import { Product } from "../entities/Product.js";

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

router.get("/reviews", async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = 10;

  const [reviews, total] = await AppDataSource.getRepository(Review).findAndCount({
    relations: { user: true, product: true },
    order: { id: "DESC" },
    skip: (page - 1) * limit,
    take: limit,
  });

  res.json({
    reviews: reviews.map((review) => ({
      id: review.id,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt,
      user: safeUser(review.user),
      product: { id: review.product.id, name: review.product.name },
    })),
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
});

router.delete("/reviews/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ message: "Invalid review id" });
    return;
  }
  await AppDataSource.getRepository(Review).delete({ id });
  res.json({ message: "Review deleted" });
});

router.get("/stats", async (_req, res) => {
  const orderRepo = AppDataSource.getRepository(Order);
  const countedOrders = {
    paid: PaymentStatus.PAID,
    cancelled: OrderStatus.CANCELLED,
  };

  // Money in: paid orders that were not cancelled
  const revenueRow = await orderRepo
    .createQueryBuilder("o")
    .select("COALESCE(SUM(o.totalAmount), 0)", "revenue")
    .addSelect("COUNT(*)", "paidOrders")
    .where("o.paymentStatus = :paid AND o.status != :cancelled", countedOrders)
    .getRawOne<{ revenue: string; paidOrders: string }>();

  // How many orders in each status
  const statusRows = await orderRepo
    .createQueryBuilder("o")
    .select("o.status", "status")
    .addSelect("COUNT(*)", "count")
    .groupBy("o.status")
    .getRawMany<{ status: OrderStatus; count: string }>();

  const ordersByStatus = Object.fromEntries(
    Object.values(OrderStatus).map((status) => [
      status,
      Number(statusRows.find((row) => row.status === status)?.count ?? 0),
    ])
  );
  const totalOrders = Object.values(ordersByStatus).reduce((sum, n) => sum + n, 0);

  // Sales per day for the last 7 days (days with no sales show 0)
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - 6);

  const dailyRows = await orderRepo
    .createQueryBuilder("o")
    .select("DATE_FORMAT(o.createdAt, '%Y-%m-%d')", "day")
    .addSelect("SUM(o.totalAmount)", "total")
    .where("o.paymentStatus = :paid AND o.status != :cancelled AND o.createdAt >= :since", {
      ...countedOrders,
      since,
    })
    .groupBy("day")
    .getRawMany<{ day: string; total: string }>();

  const totalsByDay = new Map(dailyRows.map((row) => [row.day, Number(row.total)]));
  const pad = (n: number) => String(n).padStart(2, "0");
  const dailySales = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(since);
    date.setDate(since.getDate() + i);
    const key = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    return { date: key, total: totalsByDay.get(key) ?? 0 };
  });

  const productRepo = AppDataSource.getRepository(Product);
  const customers = await AppDataSource.getRepository(User).count({
    where: { role: UserRole.CUSTOMER },
  });
  const products = await productRepo.count();
  const lowStock = await productRepo
    .createQueryBuilder("p")
    .where("p.stock <= :limit", { limit: 5 })
    .getCount();

  const recent = await orderRepo.find({
    relations: { user: true },
    order: { id: "DESC" },
    take: 5,
  });

  res.json({
    revenue: Number(revenueRow?.revenue ?? 0),
    paidOrders: Number(revenueRow?.paidOrders ?? 0),
    totalOrders,
    ordersByStatus,
    customers,
    products,
    lowStock,
    dailySales,
    recentOrders: recent.map((order) => ({
      id: order.id,
      totalAmount: order.totalAmount,
      status: order.status,
      paymentStatus: order.paymentStatus,
      createdAt: order.createdAt,
      user: safeUser(order.user),
    })),
  });
});

export default router;