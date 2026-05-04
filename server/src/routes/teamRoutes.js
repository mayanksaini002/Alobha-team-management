import { Router } from "express";
import {
  createTeam,
  getDashboard,
  listTeams,
  updateTeamMembers,
} from "../controllers/teamController.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { ROLES } from "../utils/constants.js";

export const teamRouter = Router();

teamRouter.use(requireAuth);
teamRouter.get("/", asyncHandler(listTeams));
teamRouter.get("/:teamId/dashboard", asyncHandler(getDashboard));
teamRouter.post(
  "/",
  requireRole(ROLES.SUPER_ADMIN),
  asyncHandler(createTeam)
);
teamRouter.patch(
  "/:teamId/members",
  requireRole(ROLES.SUPER_ADMIN, ROLES.TEAM_ADMIN),
  asyncHandler(updateTeamMembers)
);
