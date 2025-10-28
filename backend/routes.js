import { Router } from "express";
import { registerUser, SendOtp, loginUser, verifyOtp, resetPassword, requireAuth, getMe, updateMe } from "./controller.js";
const router = Router();
router.get("/", (req, res) => {
    res.send("API is running...");
});
router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/send-otp", SendOtp);
router.post("/verify-otp", verifyOtp);
router.post("/reset-password", resetPassword);
router.get("/me", requireAuth, getMe);
router.put("/me", requireAuth, updateMe);
export default router;