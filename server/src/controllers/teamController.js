import mongoose from "mongoose";
import { Team } from "../models/Team.js";
import { User } from "../models/User.js";
import { Task } from "../models/Task.js";
import { ROLES } from "../utils/constants.js";
import { AppError } from "../utils/errors.js";
import { ensureTeamAccess } from "../services/access.js";

async function syncTeamAdminRole(userId) {
  const user = await User.findById(userId);
  if (!user || user.role === ROLES.SUPER_ADMIN) {
    return;
  }

  const managesAnyTeam = await Team.exists({ admin: user._id });
  user.role = managesAnyTeam ? ROLES.TEAM_ADMIN : ROLES.TEAM_MEMBER;
  await user.save();
}

export async function listTeams(req, res) {
  const query =
    req.user.role === ROLES.SUPER_ADMIN ? {} : { _id: { $in: req.user.teams } };

  const teams = await Team.find(query)
    .populate("admin", "name email role")
    .populate("members", "name email role")
    .sort({ createdAt: -1 });

  res.json({ teams });
}

export async function createTeam(req, res) {
  const { name, description, adminId, memberIds = [] } = req.body;

  const admin = await User.findById(adminId);
  if (!admin) {
    throw new AppError(404, "Team admin not found");
  }

  if (admin.role === ROLES.SUPER_ADMIN) {
    throw new AppError(400, "Super admin cannot be assigned as a team admin");
  }

  const uniqueMemberIds = [...new Set([adminId, ...memberIds])];
  const members = await User.find({ _id: { $in: uniqueMemberIds } });

  if (members.length !== uniqueMemberIds.length) {
    throw new AppError(400, "One or more selected users do not exist");
  }

  if (members.some((member) => member.role === ROLES.SUPER_ADMIN)) {
    throw new AppError(400, "Super admin cannot be assigned to a team");
  }

  admin.role = ROLES.TEAM_ADMIN;
  await admin.save();

  const team = await Team.create({
    name,
    description,
    admin: admin._id,
    members: uniqueMemberIds,
  });

  await User.updateMany(
    { _id: { $in: uniqueMemberIds } },
    { $addToSet: { teams: team._id } }
  );

  const populatedTeam = await Team.findById(team._id)
    .populate("admin", "name email role")
    .populate("members", "name email role");

  res.status(201).json({ team: populatedTeam });
}

export async function updateTeamMembers(req, res) {
  const { teamId } = req.params;
  const { adminId, memberIds = [] } = req.body;

  const team = await ensureTeamAccess(req.user, teamId);
  if (!team) {
    throw new AppError(404, "Team not found");
  }

  if (
    req.user.role !== ROLES.SUPER_ADMIN &&
    team.admin.toString() !== req.user._id.toString()
  ) {
    throw new AppError(403, "Only the team admin can update this team");
  }

  const uniqueMemberIds = [...new Set([adminId, ...memberIds])];
  const users = await User.find({ _id: { $in: uniqueMemberIds } });

  if (users.length !== uniqueMemberIds.length) {
    throw new AppError(400, "One or more selected users do not exist");
  }

  if (users.some((user) => user.role === ROLES.SUPER_ADMIN)) {
    throw new AppError(400, "Super admin cannot be assigned to a team");
  }

  const nextAdmin = users.find((user) => user._id.toString() === adminId);
  if (nextAdmin?.role === ROLES.SUPER_ADMIN) {
    throw new AppError(400, "Super admin cannot be assigned as a team admin");
  }

  const previousAdminId = team.admin.toString();

  team.admin = adminId;
  team.members = uniqueMemberIds;
  await team.save();

  await User.updateMany({ teams: team._id }, { $pull: { teams: team._id } });
  await User.updateMany(
    { _id: { $in: uniqueMemberIds } },
    { $addToSet: { teams: team._id } }
  );

  await syncTeamAdminRole(previousAdminId);
  await syncTeamAdminRole(adminId);

  const populatedTeam = await Team.findById(team._id)
    .populate("admin", "name email role")
    .populate("members", "name email role");

  res.json({ team: populatedTeam });
}

export async function getDashboard(req, res) {
  const { teamId } = req.params;
  const team = await ensureTeamAccess(req.user, teamId);

  if (!team) {
    throw new AppError(404, "Team not found");
  }

  const [summary] = await Task.aggregate([
    {
      $match: {
        team: new mongoose.Types.ObjectId(teamId),
        isDeleted: false,
      },
    },
    {
      $group: {
        _id: "$team",
        total: { $sum: 1 },
        todo: {
          $sum: {
            $cond: [{ $eq: ["$status", "todo"] }, 1, 0],
          },
        },
        inProgress: {
          $sum: {
            $cond: [{ $eq: ["$status", "in-progress"] }, 1, 0],
          },
        },
        done: {
          $sum: {
            $cond: [{ $eq: ["$status", "done"] }, 1, 0],
          },
        },
        highPriority: {
          $sum: {
            $cond: [{ $eq: ["$priority", "high"] }, 1, 0],
          },
        },
      },
    },
  ]);

  const recentTasks = await Task.find({
    team: teamId,
    isDeleted: false,
  })
    .populate("assignedTo", "name email")
    .sort({ updatedAt: -1 })
    .limit(5);

  res.json({
    team,
    summary: summary || {
      total: 0,
      todo: 0,
      inProgress: 0,
      done: 0,
      highPriority: 0,
    },
    recentTasks,
  });
}
