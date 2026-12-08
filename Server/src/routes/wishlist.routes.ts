import { Router } from "express";
import { AppDataSource } from "../config/data-source.js";
import { Product } from "../entities/Product.js";
import { WishlistItem } from "../entities/WishlistItem.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  const items = await AppDataSource.getRepository(WishlistItem).find({
    where: { user: { id: req.user!.id } },
    relations: { product: { category: true } },
    order: { id: "DESC" },
  });
  res.json(items.map((item) => item.product));
});

router.post("/", async (req, res) => {
  const productId = Number(req.body.productId);
  if (!Number.isInteger(productId)) {
    res.status(400).json({ message: "A valid productId is required" });
    return;
  }

  const product = await AppDataSource.getRepository(Product).findOneBy({ id: productId });
  if (!product) {
    res.status(404).json({ message: "Product not found" });
    return;
  }

  const repo = AppDataSource.getRepository(WishlistItem);
  const existing = await repo.findOne({
    where: { user: { id: req.user!.id }, product: { id: productId } },
  });
  if (!existing) {
    await repo.save(repo.create({ user: req.user!, product }));
  }
  res.status(201).json({ message: "Added to wishlist" });
});

router.delete("/:productId", async (req, res) => {
  const productId = Number(req.params.productId);
  const repo = AppDataSource.getRepository(WishlistItem);
  const item = await repo.findOne({
    where: { user: { id: req.user!.id }, product: { id: productId } },
  });
  if (item) await repo.remove(item);
  res.json({ message: "Removed from wishlist" });
});

export default router;