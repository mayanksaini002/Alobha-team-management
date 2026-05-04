import { Team } from "../models/Team.js";
import { User } from "../models/User.js";
import { ROLES } from "../utils/constants.js";
import { AppError } from "../utils/errors.js";

export async function ensureTeamAccess(user, teamId) {
  if (user.role === ROLES.SUPER_ADMIN) {
    return Team.findById(teamId);
  }

  const hasAccess = user.teams.some((memberTeamId) => memberTeamId.toString() === teamId.toString());

  if (!hasAccess) {
    throw new AppError(403, "You can only access teams you belong to");
  }

  return Team.findById(teamId);
}

export async function ensureAssignableUser(teamId, userId) {
  const member = await User.findOne({
    _id: userId,
    teams: teamId,
  }).select("_id name email role teams");

  if (!member) {
    throw new AppError(400, "Assigned user must belong to the same team");
  }

  return member;
}
