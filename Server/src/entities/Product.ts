import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, Relation } from "typeorm";
import { Category } from "./Category.js";
import { decimalTransformer } from "./transformers.js";

@Entity ("products")
export class Product {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ type: "varchar", length: 200 })
    name!: string;

    @Column({ type: "text" })
    description!: string;

    @Column({ type: "decimal", precision: 10, scale: 2, transformer: decimalTransformer })
    price!: number;

    @Column({ type: "int", default: 0 })
    stock!: number;

    @Column({ type: "varchar", length: 500, nullable: true })
    imageURL!: string | null;

    @ManyToOne(() => Category, (category) => category.products, { onDelete: "SET NULL", nullable: true })
    category!: Relation<Category> | null;

    @CreateDateColumn()
    createdAT! : Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}