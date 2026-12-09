import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from "typeorm";

export enum OtpPurpose {
  LOGIN = "login",
  SIGNUP = "signup",
}

@Entity("otp_codes")
export class OtpCode {
  @PrimaryGeneratedColumn()
  id!: number;

  @Index()
  @Column({ type: "varchar", length: 255 })
  email!: string;

  @Column({ type: "enum", enum: OtpPurpose })
  purpose!: OtpPurpose;

  @Column({ type: "varchar", length: 64 })
  codeHash!: string;

  @Column({ type: "int", default: 0 })
  attempts!: number;

  // Only used for sign up: held here until the email is confirmed
  @Column({ type: "varchar", length: 255, nullable: true })
  pendingName!: string | null;

  @Column({ type: "varchar", length: 255, nullable: true })
  pendingPasswordHash!: string | null;

  @Column({ type: "datetime" })
  expiresAt!: Date;

  @CreateDateColumn()
  createdAt!: Date;
}