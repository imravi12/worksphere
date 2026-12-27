
import { Router } from "express";

import {
  register,
  login,
  demoLogin,
  refresh,
  logout,
  getMe,
} from "../controllers/authController";

import authMiddleware from "../middleware/authMiddleware";

import {
  loginLimiter,
  registerLimiter,
  refreshLimiter,
} from "../middleware/authRateLimiter";

const router = Router();

router.post("/register", registerLimiter, register);
router.post("/login", loginLimiter, login);
router.post("/demo", loginLimiter, demoLogin);
router.post("/refresh", refreshLimiter, refresh);
router.post("/logout", logout);
router.get("/me", authMiddleware, getMe);

export default router;
