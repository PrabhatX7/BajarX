import { Router } from "express";
import { AppDataSource } from "../config/data-source.js";
import { Category } from "../entities/Category.js";
import { requireAdmin, requireAuth } from "../middlewares/auth.js";
import { slugify } from "../utils/slugify.js";
const router = Router();
// PUBLIC: anyone can see the categories
router.get("/", async (_req, res) => {
    const categories = await AppDataSource.getRepository(Category).find({
        order: { name: "ASC" },
    });
    res.json(categories);
});
// ADMIN: create a category
router.post("/", requireAuth, requireAdmin, async (req, res) => {
    const name = String(req.body.name ?? "").trim();
    const slug = slugify(name);
    if (!name || !slug) {
        res.status(400).json({ message: "A valid category name is required " });
        return;
    }
    const repo = AppDataSource.getRepository(Category);
    const exists = await repo.findOne({ where: [{ name }, { slug }] });
    if (exists) {
        res.status(409).json({ message: "Category already exists." });
        return;
    }
    const category = await repo.save(repo.create({ name, slug }));
    res.status(201).json(category);
});
// ADMIN: rename a category
router.put("/:id", requireAuth, requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
        res.status(404).json({ message: "Invalid category id" });
        return;
    }
    const repo = AppDataSource.getRepository(Category);
    const category = await repo.findOneBy({ id });
    if (!category) {
        res.status(404).json({ message: " Category not found " });
        return;
    }
    const name = String(req.body.name ?? "").trim();
    const slug = slugify(name);
    if (!name || !slug) {
        res.status(400).json({ message: "A valid category name is required" });
        return;
    }
    const duplicate = await repo.findOne({ where: [{ name }, { slug }] });
    if (duplicate && duplicate.id !== id) {
        res
            .status(409)
            .json({ message: "Another category already uses this name" });
        return;
    }
    category.name = name;
    category.slug = slug;
    await repo.save(category);
    res.json(category);
});
// ADMIN: delete a category
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
        res.status(400).json({ message: "Invalid category id" });
        return;
    }
    const repo = AppDataSource.getRepository(Category);
    const category = await repo.findOneBy({ id });
    if (!category) {
        res.status(404).json({ message: "Category not found" });
        return;
    }
    await repo.delete({ id });
    res.json({ message: "Category deleted" });
});
export default router;
