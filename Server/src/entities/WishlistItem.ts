import { Entity, PrimaryGeneratedColumn, ManyToOne, Unique, CreateDateColumn, Relation } from "typeorm";
import { User } from "./User.js";
import { Product } from "./Product.js";

@Entity("wishlist_items")
@Unique(["user","product"])
export class WishlistItem {
    @PrimaryGeneratedColumn()
    id!: number;

    @ManyToOne(() => User, {onDelete: "CASCADE", nullable: false })
    user!: Relation<User>;

    @ManyToOne (() => Product, {onDelete: "CASCADE", nullable: false })
    product!: Relation<Product>;

    @CreateDateColumn()
    createdAt!: Date;
}
