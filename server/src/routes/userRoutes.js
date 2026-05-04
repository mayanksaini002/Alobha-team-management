import { Router } from "express";
import {
  createUser,
  deleteUser,
  listAssignableUsers,
  listUsers,
  updateUser,
} from "../controllers/userController.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";

export const userRouter = Router();

userRouter.use(requireAuth);
userRouter.get("/assignable", asyncHandler(listAssignableUsers));
userRouter.get("/", asyncHandler(listUsers));
userRouter.post("/", asyncHandler(createUser));
userRouter.patch("/:userId", asyncHandler(updateUser));
userRouter.delete("/:userId", asyncHandler(deleteUser));
