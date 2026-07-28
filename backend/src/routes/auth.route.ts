import express from "express";
import {
  getUser,
  loginUser,
  logout,
  refreshToken,
  registerUser,
  requestPasswordReset,
  resetPassword,
  verifyResetOtp,
} from "../controllers/auth.controller";
import { verifyToken } from "../middleware/auth.middleware";

const router = express.Router();

// POST /api/auth/register

router.post("/register", registerUser);

// POST /api/auth/login
router.post("/login", loginUser);

// POST /api/auth/logout
router.post("/logout", verifyToken, logout);

// POST /api/auth/refresh
router.post("/refresh", refreshToken);

// GET /api/auth/me
router.get("/me", verifyToken, getUser);

// POST /api/auth/forgot-password
router.post("/forgot-password", requestPasswordReset);

// POST /api/auth/verify-reset-otp
router.post("/verify-reset-otp", verifyResetOtp);

// POST /api/auth/reset-password
router.post("/reset-password", resetPassword);

export default router;
