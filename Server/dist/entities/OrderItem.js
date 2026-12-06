var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from "typeorm";
import { Order } from "./Order.js";
import { Product } from "./Product.js";
import { decimalTransformer } from "./transformers.js";
let OrderItem = class OrderItem {
    id;
    order;
    product;
    productName;
    price;
    quantity;
};
__decorate([
    PrimaryGeneratedColumn(),
    __metadata("design:type", Number)
], OrderItem.prototype, "id", void 0);
__decorate([
    ManyToOne(() => Order, (order) => order.items, { onDelete: "CASCADE", nullable: false }),
    __metadata("design:type", Object)
], OrderItem.prototype, "order", void 0);
__decorate([
    ManyToOne(() => Product, { onDelete: "SET NULL", nullable: true }),
    __metadata("design:type", Object)
], OrderItem.prototype, "product", void 0);
__decorate([
    Column({ type: "varchar", length: 200 }),
    __metadata("design:type", String)
], OrderItem.prototype, "productName", void 0);
__decorate([
    Column({ type: "decimal", precision: 10, scale: 2, transformer: decimalTransformer }),
    __metadata("design:type", Number)
], OrderItem.prototype, "price", void 0);
__decorate([
    Column({ type: "int" }),
    __metadata("design:type", Number)
], OrderItem.prototype, "quantity", void 0);
OrderItem = __decorate([
    Entity("order_items")
], OrderItem);
export { OrderItem };
