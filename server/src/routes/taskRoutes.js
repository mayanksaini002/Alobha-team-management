import { Router } from "express";
import {
  createTask,
  deleteTask,
  listTasks,
  updateTask,
} from "../controllers/taskController.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";

export const taskRouter = Router();

taskRouter.use(requireAuth);
taskRouter.get("/", asyncHandler(listTasks));
taskRouter.post("/", asyncHandler(createTask));
taskRouter.patch("/:taskId", asyncHandler(updateTask));
taskRouter.delete("/:taskId", asyncHandler(deleteTask));
