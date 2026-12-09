import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, OneToMany, Relation, } from "typeorm";
import { User } from "./User.js";
import { OrderItem } from "./OrderItem.js";
import { decimalTransformer } from "./transformers.js";

export enum OrderStatus {
  PENDING = "pending",
  PROCESSING = "processing",
  SHIPPED = "shipped",
  DELIVERED = "delivered",
  CANCELLED = "cancelled",
}

export enum PaymentStatus {
  UNPAID = "unpaid",
  PAID = "paid",
   PENDING = "pending",
  CANCELLED = "cancelled",
  FAILED = "failed",
}

@Entity("orders")
export class Order {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => User, { nullable: false })
  user!: Relation<User>;

  @Column({
  type: "decimal", precision: 10, scale: 2, transformer: decimalTransformer, })
  totalAmount!: number;

  @Column({ type: "enum", enum: OrderStatus, default: OrderStatus.PENDING })
  status!: OrderStatus;

  @Column({ type: "enum", enum: PaymentStatus, default: PaymentStatus.UNPAID })
  paymentStatus!: PaymentStatus;

  @Column({ type: "varchar", length: 20, nullable: true })
  paymentMethod!: string | null;

  @Column({ type: "varchar", length: 255, nullable: true })
  paymentRef!: string | null;

  @Column({ type: "varchar", length: 255 })
  shippingAddress!: string;

  @Column({ type: "varchar", length: 20 })
  phone!: string;

  @OneToMany(() => OrderItem, (item) => item.order, { cascade: true })
  items! : Relation<OrderItem>[];

  @CreateDateColumn()
  createdAt! : Date;
}
