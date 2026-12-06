import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, Unique, Relation } from "typeorm";
import { User } from "./User.js";
import { Product } from "./Product.js";

@Entity("cart_items")
@Unique(["user", "product"])
export class CartItem {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => User, {onDelete: "CASCADE", nullable: false })
  user!: Relation<User>;

  @ManyToOne(() => Product, {onDelete: "CASCADE", nullable: false })
  product!: Relation<Product>;

  @Column({ type: "int", default: 1 })
  quantity!: number;
}