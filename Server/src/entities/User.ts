import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from "typeorm";

export enum UserRole {
  CUSTOMER = "customer",
  ADMIN = "admin",
}
@Entity("users")
export class User {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "varchar", length: 255, unique: true })
  email!: string;

  @Column({ type: "varchar", length: 255 })
  name!: string;

  @Column({ type: "varchar", length: 500, nullable: true })
  avatar!: string | null;

  @Column({ type: "varchar", length: 255, unique: true, nullable: true })
  googleId!: string | null;

  @Column({ type: "varchar", length: 255, nullable: true })
  password!: string | null;

  @Column({ type: "enum", enum: UserRole, default: UserRole.CUSTOMER })
  role!: UserRole;

  @Column({ type: "varchar", length: 64, nullable: true })
  otpHash!: string | null;

  @Column({ type: "datetime", nullable: true })
  otpExpiresAt!: Date | null;

  @Column({ type: "int", default: 0 })
  otpAttempts!: number;

  @CreateDateColumn()
  created!: Date;
}
