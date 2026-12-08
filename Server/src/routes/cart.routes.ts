import { Router } from "express";
import { AppDataSource } from "../config/data-source.js";
import { CartItem } from "../entities/CartItem.js";
import { Product } from "../entities/Product.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

const MAX_QTY = 99;

const parseQuantity = (value: unknown) => {
  const quantity = Number(value);
  return Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_QTY ? quantity : null;
};

const getCart = async (userId: number) => {
  const items = await AppDataSource.getRepository(CartItem).find({
    where: { user: { id: userId } },
    relations: { product: { category: true } },
    order: { id: "DESC" },
  });
  const subtotal =
    Math.round(items.reduce((sum, item) => sum + item.product.price * item.quantity, 0) * 100) / 100;
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  return { items, subtotal, itemCount };
};

router.get("/", async (req, res) => {
  res.json(await getCart(req.user!.id));
});

router.post("/", async (req, res) => {
  const productId = Number(req.body.productId);
  const quantity = parseQuantity(req.body.quantity ?? 1);
  if (!Number.isInteger(productId) || quantity === null) {
    res.status(400).json({ message: "A valid productId and quantity are required" });
    return;
  }

  const product = await AppDataSource.getRepository(Product).findOneBy({ id: productId });
  if (!product) {
    res.status(404).json({ message: "Product not found" });
    return;
  }

  const repo = AppDataSource.getRepository(CartItem);
  const userId = req.user!.id;
  const existing = await repo.findOne({
    where: { user: { id: userId }, product: { id: productId } },
  });

  const newQuantity = (existing?.quantity ?? 0) + quantity;
  if (newQuantity > product.stock) {
    res.status(400).json({
      message: product.stock === 0 ? "This product is out of stock" : `Only ${product.stock} left in stock`,
    });
    return;
  }

  if (existing) {
    existing.quantity = newQuantity;
    await repo.save(existing);
  } else {
    await repo.save(repo.create({ user: req.user!, product, quantity }));
  }
  res.status(201).json(await getCart(userId));
});

router.put("/:productId", async (req, res) => {
  const productId = Number(req.params.productId);
  const quantity = parseQuantity(req.body.quantity);
  if (!Number.isInteger(productId) || quantity === null) {
    res.status(400).json({ message: "A valid quantity is required" });
    return;
  }

  const userId = req.user!.id;
  const repo = AppDataSource.getRepository(CartItem);
  const item = await repo.findOne({
    where: { user: { id: userId }, product: { id: productId } },
    relations: { product: true },
  });
  if (!item) {
    res.status(404).json({ message: "Item is not in your cart" });
    return;
  }
  if (quantity > item.product.stock) {
    res.status(400).json({ message: `Only ${item.product.stock} left in stock` });
    return;
  }

  item.quantity = quantity;
  await repo.save(item);
  res.json(await getCart(userId));
});

router.delete("/:productId", async (req, res) => {
  const productId = Number(req.params.productId);
  const userId = req.user!.id;
  const repo = AppDataSource.getRepository(CartItem);
  const item = await repo.findOne({
    where: { user: { id: userId }, product: { id: productId } },
  });
  if (item) await repo.remove(item);
  res.json(await getCart(userId));
});

export default router;