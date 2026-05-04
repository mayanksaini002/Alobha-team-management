import { Router } from "express";
import {
  getSetupStatus,
  login,
  me,
  register,
} from "../controllers/authController.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";

export const authRouter = Router();

authRouter.get("/setup-status", asyncHandler(getSetupStatus));
authRouter.post("/register", asyncHandler(register));
authRouter.post("/login", asyncHandler(login));
authRouter.get("/me", requireAuth, asyncHandler(me));
