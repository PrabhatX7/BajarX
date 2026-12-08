import { Entity, PrimaryGeneratedColumn, Column, OneToMany, Relation } from "typeorm" ;
import { Product } from "./Product.js";

@Entity("categories")
export class Category {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ type: "varchar", length: 100, unique: true })
    name!: string;

    @Column({ type: "varchar", length: 120, unique: true })
    slug!: string;

    @OneToMany(() => Product, (product) => product.category)
    products!: Relation<Product>[];
}