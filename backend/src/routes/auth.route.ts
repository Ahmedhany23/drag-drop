import express from "express";
import {
  getUser,
  loginUser,
  logout,
  refreshToken,
  registerUser,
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


export default router;
