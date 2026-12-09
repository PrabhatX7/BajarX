import { Router } from "express";
import { Not } from "typeorm";
import { AppDataSource } from "../config/data-source.js";
import { OrderStatus, PaymentStatus } from "../entities/Order.js";
import { OrderItem } from "../entities/OrderItem.js";
import { Product } from "../entities/Product.js";
import { Review } from "../entities/Review.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();

// A user may review a product only if one of THEIR paid, non-cancelled orders contains it
const hasBought = async (userId: number, productId: number) =>
  (await AppDataSource.getRepository(OrderItem).count({
    where: {
      product: { id: productId },
      order: {
        user: { id: userId },
        paymentStatus: PaymentStatus.PAID,
        status: Not(OrderStatus.CANCELLED),
      },
    },
  })) > 0;

// PUBLIC: all reviews of a product, with the average rating
router.get("/product/:productId", async (req, res) => {
  const productId = Number(req.params.productId);
  if (!Number.isInteger(productId)) {
    res.status(400).json({ message: "Invalid product id" });
    return;
  }

  const repo = AppDataSource.getRepository(Review);
  const reviews = await repo.find({
    where: { product: { id: productId } },
    relations: { user: true },
    order: { id: "DESC" },
    take: 50,
  });

  const stats = await repo
    .createQueryBuilder("r")
    .select("COUNT(*)", "count")
    .addSelect("COALESCE(AVG(r.rating), 0)", "average")
    .where("r.productId = :productId", { productId })
    .getRawOne<{ count: string; average: string }>();

  res.json({
    average: Math.round(Number(stats?.average ?? 0) * 10) / 10,
    count: Number(stats?.count ?? 0),
    reviews: reviews.map((review) => ({
      id: review.id,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt,
      user: { name: review.user.name, avatar: review.user.avatar },
    })),
  });
});

// LOGGED IN: can I review this product, and what did I write before?
router.get("/product/:productId/mine", requireAuth, async (req, res) => {
  const productId = Number(req.params.productId);
  if (!Number.isInteger(productId)) {
    res.status(400).json({ message: "Invalid product id" });
    return;
  }

  const mine = await AppDataSource.getRepository(Review).findOne({
    where: { product: { id: productId }, user: { id: req.user!.id } },
  });

  res.json({
    canReview: await hasBought(req.user!.id, productId),
    myReview: mine ? { id: mine.id, rating: mine.rating, comment: mine.comment } : null,
  });
});

// LOGGED IN: write a review, or update my existing one (one review per product)
router.post("/", requireAuth, async (req, res) => {
  const productId = Number(req.body.productId);
  const rating = Number(req.body.rating);
  const comment = String(req.body.comment ?? "").trim();

  if (!Number.isInteger(productId) || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    res.status(400).json({ message: "A product and a rating from 1 to 5 are required" });
    return;
  }
  if (comment.length > 1000) {
    res.status(400).json({ message: "The comment is too long (maximum 1000 characters)" });
    return;
  }

  const product = await AppDataSource.getRepository(Product).findOneBy({ id: productId });
  if (!product) {
    res.status(404).json({ message: "Product not found" });
    return;
  }

  if (!(await hasBought(req.user!.id, productId))) {
    res
      .status(403)
      .json({ message: "Only customers who bought and paid for this product can review it" });
    return;
  }

  const repo = AppDataSource.getRepository(Review);
  let review = await repo.findOne({
    where: { product: { id: productId }, user: { id: req.user!.id } },
  });

  if (review) {
    review.rating = rating;
    review.comment = comment || null;
  } else {
    review = repo.create({ user: req.user!, product, rating, comment: comment || null });
  }
  await repo.save(review);

  res.status(201).json({ id: review.id, rating: review.rating, comment: review.comment });
});

export default router;