var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne } from "typeorm";
import { User } from "./User.js";
let RefreshToken = class RefreshToken {
    id;
    user;
    tokenHash;
    expiresAt;
    createdAt;
};
__decorate([
    PrimaryGeneratedColumn(),
    __metadata("design:type", Number)
], RefreshToken.prototype, "id", void 0);
__decorate([
    ManyToOne(() => User, { onDelete: "CASCADE", nullable: false }),
    __metadata("design:type", Object)
], RefreshToken.prototype, "user", void 0);
__decorate([
    Column({ type: "varchar", length: 64, unique: true }),
    __metadata("design:type", String)
], RefreshToken.prototype, "tokenHash", void 0);
__decorate([
    Column({ type: "datetime" }),
    __metadata("design:type", Date)
], RefreshToken.prototype, "expiresAt", void 0);
__decorate([
    CreateDateColumn(),
    __metadata("design:type", Date)
], RefreshToken.prototype, "createdAt", void 0);
RefreshToken = __decorate([
    Entity("refresh_tokens")
], RefreshToken);
export { RefreshToken };
