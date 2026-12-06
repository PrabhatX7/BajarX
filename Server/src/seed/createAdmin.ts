import "reflect-metadata";
import "dotenv/config";
import bcrypt from "bcryptjs";
import { AppDataSource } from "../config/data-source.js";
import { User, UserRole } from "../entities/User.js";

await AppDataSource.initialize();
const repo = AppDataSource.getRepository(User);

const email = process.env.ADMIN_EMAIL as string;
const existing = await repo.findOneBy({ email });

if (existing) {
  console.log("Admin already exists");
} else {
  const admin = repo.create({
    name: process.env.ADMIN_NAME as string,
    email,
    password: await bcrypt.hash(process.env.ADMIN_PASSWORD as string, 10),
    role: UserRole.ADMIN,
  });
  await repo.save(admin);
  console.log("Admin created");
}

await AppDataSource.destroy();
