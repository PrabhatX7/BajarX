import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, Relation } from "typeorm";
import { Order } from "./Order.js";
import { Product } from "./Product.js";
import { decimalTransformer } from "./transformers.js";

@Entity( "order_items")
export class OrderItem {
    @PrimaryGeneratedColumn()
    id!: number;

    @ManyToOne(() => Order, (order) => order.items, { onDelete: "CASCADE", nullable: false })
    order!: Relation<Order>;

    @ManyToOne(() => Product, { onDelete: "SET NULL", nullable: true })
    product!: Relation<Product> | null;

    @Column({ type: "varchar", length: 200 })
    productName!: string;

    @Column({ type: "decimal", precision: 10, scale: 2, transformer: decimalTransformer })
    price!: number;

    @Column ({ type: "int" })
    quantity!: number;

}