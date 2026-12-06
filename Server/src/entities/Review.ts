import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, Unique, Relation } from "typeorm";
import { User } from "./User.js";
import { Product } from "./Product.js";

@Entity("reviews")
@Unique(["user", "product"])
export class Review {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => User, { onDelete: "CASCADE", nullable: false })
  user!: Relation<User>;

  @ManyToOne(() => Product, { onDelete: "CASCADE", nullable: false })
  product!: Relation<Product>;

  @Column({ type: "int" })
  rating!: number;

  @Column({ type: "text", nullable: true })
  comment!: string | null;

  @CreateDateColumn()
  createdAt!: Date;
}