import { User } from "./schema.js";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || "test";

// In-memory OTP store (use Redis in production)
const otpStore = new Map(); // email -> { otp, expiresAt }

export const registerUser = async (req, res) => {
    const { name, email, password, phone } = req.body;
    try {
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: "User already exists" });
        }
        const newUser = new User({ name, email, password, phone });
        await newUser.save();
        const token = jwt.sign({ email: newUser.email, id: newUser._id }, JWT_SECRET, { expiresIn: "1h" });
        return res.status(201).json({ message: "User registered successfully", token });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Server error" });
    }
};

export const loginUser = async (req, res) => {
    const { email, password } = req.body;
    try {
        const user = await User.findOne({ email, password });
        if (!user) {
            return res.status(400).json({ message: "Invalid credentials" });
        }
        const token = jwt.sign({ email: user.email, id: user._id }, JWT_SECRET, { expiresIn: "1h" });
        return res.status(200).json({ message: "Login successful", user, token });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Server error" });
    }
};

export const SendOtp = async (req, res) => {
    const { email } = req.body;
    try {
        const otp = String(Math.floor(100000 + Math.random() * 900000));
        otpStore.set(email, { otp, expiresAt: Date.now() + 5 * 60 * 1000 });

        const smtpUser = process.env.SMTP_USER;
        const smtpPass = process.env.SMTP_PASS;

        if (!smtpUser || !smtpPass) {
            console.warn("SMTP_USER/SMTP_PASS not set. Skipping email send. Development mode.");
            console.log(`OTP for ${email} is ${otp}`);
            return res.status(200).json({ message: "OTP generated", sent: false });
        }

        const transport = nodemailer.createTransport({
            host: process.env.SMTP_HOST || "smtp.gmail.com",
            port: Number(process.env.SMTP_PORT || 465),
            secure: String(process.env.SMTP_SECURE || "true").toLowerCase() === "true",
            auth: { user: smtpUser, pass: smtpPass },
            logger: String(process.env.SMTP_DEBUG || "false").toLowerCase() === "true",
            debug: String(process.env.SMTP_DEBUG || "false").toLowerCase() === "true",
        });
        try {
            await transport.verify();
        } catch (verifyErr) {
            console.error("SMTP verify failed:", verifyErr?.response || verifyErr?.message || verifyErr);
            throw verifyErr;
        }
        await transport.sendMail({
            from: process.env.SMTP_FROM || smtpUser,
            to: email,
            subject: "Your OTP Code",
            text: `Your OTP code is ${otp}`,
        });
        console.log(`OTP for ${email} is ${otp}`);
        return res.status(200).json({ message: "OTP sent", sent: true });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to send OTP" });
    }
};

export const verifyOtp = async (req, res) => {
    const { email, otp } = req.body;
    try {
        const record = otpStore.get(email);
        if (!record) return res.status(400).json({ message: "OTP not found. Request a new code." });
        if (Date.now() > record.expiresAt) {
            otpStore.delete(email);
            return res.status(400).json({ message: "OTP expired. Request a new code." });
        }
        if (String(otp) !== String(record.otp)) {
            return res.status(400).json({ message: "Invalid OTP." });
        }
        // Mark as verified but keep the code available for a short time
        // so the client can complete password reset using the same OTP.
        otpStore.set(email, { ...record, verified: true });
        return res.status(200).json({ verified: true });
    } catch (e) {
        console.error(e);
        return res.status(500).json({ message: "Server error" });
    }
};

export const resetPassword = async (req, res) => {
    const { email, otp, password } = req.body;
    try {
        const record = otpStore.get(email);
        if (!record) return res.status(400).json({ message: "OTP not found. Request a new code." });
        if (Date.now() > record.expiresAt) {
            otpStore.delete(email);
            return res.status(400).json({ message: "OTP expired. Request a new code." });
        }
        // Accept if the same OTP matches OR the code was already verified
        if (!(String(otp) === String(record.otp) || record.verified === true)) {
            return res.status(400).json({ message: "Invalid OTP." });
        }
        const user = await User.findOne({ email });
        if (!user) return res.status(404).json({ message: "User not found" });
        user.password = password; // NOTE: hash in production
        await user.save();
        otpStore.delete(email);
        return res.status(200).json({ message: "Password updated successfully" });
    } catch (e) {
        console.error(e);
        return res.status(500).json({ message: "Server error" });
    }
};

// --- Auth middleware & profile endpoints ---
export const requireAuth = (req, res, next) => {
    try {
        const header = req.headers["authorization"] || "";
        const token = header.startsWith("Bearer ") ? header.slice(7) : null;
        if (!token) return res.status(401).json({ message: "Missing token" });
        const payload = jwt.verify(token, JWT_SECRET);
        req.userId = payload.id;
        next();
    } catch (e) {
        return res.status(401).json({ message: "Invalid token" });
    }
};

export const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.userId).select("name email phone holdings");
        if (!user) return res.status(404).json({ message: "User not found" });
        return res.status(200).json({
            name: user.name,
            email: user.email,
            phone: user.phone,
            holdings: user.holdings || []
        });
    } catch (e) {
        return res.status(500).json({ message: "Server error" });
    }
};

export const updateMe = async (req, res) => {
    try {
        const { name } = req.body;
        if (!name || !name.trim()) return res.status(400).json({ message: "Name is required" });
        const user = await User.findByIdAndUpdate(
            req.userId,
            { $set: { name: name.trim() } },
            { new: true }
        ).select("name email phone holdings");
        if (!user) return res.status(404).json({ message: "User not found" });
        return res.status(200).json({ message: "Profile updated", name: user.name });
    } catch (e) {
        return res.status(500).json({ message: "Server error" });
    }
};
