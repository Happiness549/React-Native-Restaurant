import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import connectDB from "../config/database.js";
import User from "../models/User.js";

const rl = readline.createInterface({ input, output });

const createAdmin = async (): Promise<void> => {
  try {
    await connectDB();

    const existingAdmin = await User.findOne({ role: "admin" });

    if (existingAdmin) {
      console.log("An admin account already exists.");
      return;
    }

    const name = await rl.question("Admin name: ");
    const email = await rl.question("Admin email: ");
    const phone = await rl.question("Admin phone: ");
    const password = await rl.question("Admin password: ");

    if (!name.trim() || !email.trim() || !phone.trim() || !password) {
      console.log("All fields are required.");
      return;
    }

    const existingUser = await User.findOne({email: email.trim().toLowerCase(),
    });

    if (existingUser) {
      console.log("A user with this email already exists.");
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await User.create({
      name,
      email,
      phone,
      password: hashedPassword,
      role: "admin",
    });

    console.log("Admin account created successfully.");
  } catch (error) {
    console.error("Admin creation failed:", error);
  } finally {
    rl.close();
    await mongoose.disconnect();
  }
};

createAdmin();