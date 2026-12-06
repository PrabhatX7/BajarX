import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, Relation } from "typeorm";
import { User } from "./User.js";

@Entity("refresh_tokens")
export class RefreshToken {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => User, { onDelete: "CASCADE", nullable: false })
  user!: Relation<User>;

  @Column({ type: "varchar", length: 64, unique: true })
  tokenHash!: string;

  @Column({ type: "datetime" })
  expiresAt!: Date;

  @CreateDateColumn()
  createdAt!: Date;
}