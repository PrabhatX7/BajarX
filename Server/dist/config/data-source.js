import "reflect-metadata";
import "dotenv/config";
import { DataSource } from "typeorm";
import { User } from "../entities/User.js";
import { Category } from "../entities/Category.js";
import { Product } from "../entities/Product.js";
import { CartItem } from "../entities/CartItem.js";
import { WishlistItem } from "../entities/WishlistItem.js";
import { Order } from "../entities/Order.js";
import { OrderItem } from "../entities/OrderItem.js";
import { Review } from "../entities/Review.js";
import { RefreshToken } from "../entities/RefreshToken.js";
import { OtpCode } from "../entities/OtpCode.js";
export const AppDataSource = new DataSource({
    type: "mysql",
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    synchronize: true,
    entities: [User, Category, Product, CartItem, WishlistItem, Order, OrderItem, Review, RefreshToken, OtpCode],
});
