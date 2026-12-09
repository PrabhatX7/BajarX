import { Router } from "express";
import { AppDataSource } from "../config/data-source.js";
import { Product } from "../entities/Product.js";
import { Category } from "../entities/Category.js";
import { requireAuth, requireAdmin } from "../middlewares/auth.js";
import { Brackets } from "typeorm";
const router = Router();
// Checks the request body and cleans it up
const parseProductBody = (body) => {
    const name = String(body.name ?? "").trim();
    const description = String(body.description ?? "").trim();
    const price = Number(body.price);
    const stock = Number(body.stock);
    const hasCategory = body.categoryId !== undefined &&
        body.categoryId !== null &&
        body.categoryId !== "";
    const categoryId = hasCategory ? Number(body.categoryId) : null;
    const imageUrl = body.imageUrl ? String(body.imageUrl).trim() : null;
    if (!name)
        return { error: "Product name is required" };
    if (!description)
        return { error: "Description is required " };
    if (!Number.isFinite(price) || price <= 0) {
        return { error: " Price must be a number greater than 0" };
    }
    if (!Number.isInteger(stock) || stock < 0) {
        return { error: "Stock must be a whole number, 0 or more" };
    }
    if (imageUrl && !/^https:\/\//i.test(imageUrl)) {
        return { error: "Image URL must start with https://" };
    }
    if (categoryId !== null && !Number.isInteger(categoryId)) {
        return { error: "Invalid category" };
    }
    return {
        data: {
            name,
            description,
            price: Math.round(price * 100) / 100,
            stock,
            categoryId,
            imageUrl,
        },
    };
};
const sortMap = {
    newest: ["product.createdAt", "DESC"],
    price_asc: ["product.price", "ASC"],
    price_desc: ["product.price", "DESC"],
    name: ["product.name", "ASC"],
};
// PUBLIC: list products (search, filter, sort, pagination)
router.get("/", async (req, res) => {
    const search = String(req.query.search ?? "").trim();
    const categoryId = Number(req.query.categoryId);
    const categorySlug = String(req.query.category ?? "").trim();
    const sort = String(req.query.sort ?? "newest");
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
    const qb = AppDataSource.getRepository(Product)
        .createQueryBuilder("product")
        .leftJoinAndSelect("product.category", "category");
    if (search) {
        qb.andWhere(new Brackets((q) => {
            q.where("product.name LIKE :search", { search: `%${search}%` }).orWhere("product.description LIKE :search", { search: `%${search}%` });
        }));
    }
    if (Number.isInteger(categoryId) && categoryId > 0) {
        qb.andWhere("category.id = :categoryId", { categoryId });
    }
    else if (categorySlug) {
        qb.andWhere("category.slug = :categorySlug", { categorySlug });
    }
    const [sortColumn, sortOrder] = sortMap[sort] ?? sortMap.newest;
    qb.orderBy(sortColumn, sortOrder)
        .addOrderBy("product.id", "DESC")
        .skip((page - 1) * limit)
        .take(limit);
    const [products, total] = await qb.getManyAndCount();
    res.json({
        products,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
    });
});
// PUBLIC: one product
router.get("/:id", async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
        res.status(400).json({ message: "Invalid product id" });
        return;
    }
    const product = await AppDataSource.getRepository(Product).findOne({
        where: { id },
        relations: { category: true },
    });
    if (!product) {
        res.status(404).json({ message: "Product not found" });
        return;
    }
    res.json(product);
});
// ADMIN: create
router.post("/", requireAuth, requireAdmin, async (req, res) => {
    const result = parseProductBody(req.body);
    if ("error" in result) {
        res.status(400).json({ message: result.error });
        return;
    }
    const { categoryId, ...fields } = result.data;
    let category = null;
    if (categoryId !== null) {
        category = await AppDataSource.getRepository(Category).findOneBy({
            id: categoryId,
        });
        if (!category) {
            res.status(400).json({ message: "Category not found" });
            return;
        }
    }
    const repo = AppDataSource.getRepository(Product);
    const product = await repo.save(repo.create({ ...fields, category }));
    res.status(201).json(product);
});
// ADMIN: update
router.put("/:id", requireAuth, requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
        res.status(400).json({ message: "Invalid product id" });
        return;
    }
    const repo = AppDataSource.getRepository(Product);
    const product = await repo.findOne({
        where: { id },
        relations: { category: true },
    });
    if (!product) {
        res.status(404).json({ message: "Product not found" });
        return;
    }
    const result = parseProductBody(req.body);
    if ("error" in result) {
        res.status(400).json({ message: result.error });
        return;
    }
    const { categoryId, ...fields } = result.data;
    let category = null;
    if (categoryId !== null) {
        category = await AppDataSource.getRepository(Category).findOneBy({
            id: categoryId,
        });
        if (!category) {
            res.status(400).json({ message: "Category not found" });
            return;
        }
    }
    Object.assign(product, fields);
    product.category = category;
    await repo.save(product);
    res.json(product);
});
// ADMIN: delete
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
        res.status(400).json({ message: "Invalid product id" });
        return;
    }
    const repo = AppDataSource.getRepository(Product);
    const product = await repo.findOneBy({ id });
    if (!product) {
        res.status(404).json({ message: "Product not found" });
        return;
    }
    await repo.delete({ id });
    res.json({ message: "Product deleted" });
});
export default router;
