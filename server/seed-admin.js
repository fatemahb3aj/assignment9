import mongoose from "mongoose";
import bcrypt from "bcrypt";
import User from "./models/User.js";

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

async function seedAdmin() {
    try {
        if (!ADMIN_EMAIL ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ADMIN_EMAIL.trim())) {
            throw new Error("A valid ADMIN_EMAIL is required");
        }

        if (!ADMIN_PASSWORD ||
            ADMIN_PASSWORD.length < 8 ||
            Buffer.byteLength(ADMIN_PASSWORD, "utf8") > 72) {
            throw new Error("ADMIN_PASSWORD must have at least 8 characters and at most 72 bytes");
        }

        await mongoose.connect(MONGODB_URI);

        await User.init();

        const email = ADMIN_EMAIL.trim().toLowerCase();

        const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);

        await User.findOneAndUpdate(
            { email },
            {
                email,
                passwordHash,
                role: "admin"
            },
            {
                upsert: true,
                runValidators: true
            }
        );

        console.log("Admin account created or updated successfully");

    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
}

seedAdmin();