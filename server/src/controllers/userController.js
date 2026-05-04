import { User } from "../models/User.js";
import { Team } from "../models/Team.js";
import { Task } from "../models/Task.js";
import { ROLES } from "../utils/constants.js";
import { AppError } from "../utils/errors.js";
import { ensureTeamAccess } from "../services/access.js";

export async function listUsers(req, res) {
  if (req.user.role !== ROLES.SUPER_ADMIN) {
    throw new AppError(403, "Only the super admin can manage users");
  }

  const users = await User.find({})
    .select("-password")
    .sort({ createdAt: -1 });

  res.json({ users });
}

export async function createUser(req, res) {
  const { name, email, password, role = ROLES.TEAM_MEMBER } = req.body;

  if (req.user.role !== ROLES.SUPER_ADMIN) {
    throw new AppError(403, "Only the super admin can manage users");
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError(409, "Email is already registered");
  }

  if (role === ROLES.SUPER_ADMIN) {
    const existingSuperAdmin = await User.exists({ role: ROLES.SUPER_ADMIN });
    if (existingSuperAdmin) {
      throw new AppError(400, "A super admin already exists");
    }
  }

  const user = await User.create({
    name,
    email,
    password,
    role,
  });

  res.status(201).json({
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      teams: user.teams,
      createdAt: user.createdAt,
    },
  });
}

export async function updateUser(req, res) {
  const { userId } = req.params;
  const { name, role, password } = req.body;

  if (req.user.role !== ROLES.SUPER_ADMIN) {
    throw new AppError(403, "Only the super admin can manage users");
  }

  const user = await User.findById(userId);
  if (!user) {
    throw new AppError(404, "User not found");
  }

  const managesTeams = await Team.exists({ admin: user._id });

  if (role !== undefined && managesTeams && role !== ROLES.TEAM_ADMIN) {
    throw new AppError(400, "Reassign team ownership before changing this admin's role");
  }

  if (role === ROLES.SUPER_ADMIN && user.teams.length > 0) {
    throw new AppError(400, "Remove the user from all teams before promoting to super admin");
  }

  if (role === ROLES.SUPER_ADMIN && user.role !== ROLES.SUPER_ADMIN) {
    throw new AppError(400, "Use the bootstrap flow for the single super admin account");
  }

  if (user.role === ROLES.SUPER_ADMIN && role && role !== ROLES.SUPER_ADMIN) {
    const superAdminCount = await User.countDocuments({ role: ROLES.SUPER_ADMIN });
    if (superAdminCount === 1) {
      throw new AppError(400, "The workspace must keep at least one super admin");
    }
  }

  if (name !== undefined) user.name = name;
  if (role !== undefined) user.role = role;
  if (password) user.password = password;

  await user.save();

  res.json({
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      teams: user.teams,
      createdAt: user.createdAt,
    },
  });
}

export async function deleteUser(req, res) {
  const { userId } = req.params;

  if (req.user.role !== ROLES.SUPER_ADMIN) {
    throw new AppError(403, "Only the super admin can manage users");
  }

  const user = await User.findById(userId);
  if (!user) {
    throw new AppError(404, "User not found");
  }

  if (user.role === ROLES.SUPER_ADMIN) {
    const superAdminCount = await User.countDocuments({ role: ROLES.SUPER_ADMIN });
    if (superAdminCount === 1) {
      throw new AppError(400, "The workspace must keep at least one super admin");
    }
  }

  const managesTeams = await Team.exists({ admin: user._id });
  if (managesTeams) {
    throw new AppError(400, "Reassign team ownership before deleting this admin");
  }

  const assignedTasks = await Task.exists({
    assignedTo: user._id,
    isDeleted: false,
  });
  if (assignedTasks) {
    throw new AppError(400, "Reassign or delete this user's active tasks before deleting them");
  }

  await Team.updateMany(
    { members: user._id },
    { $pull: { members: user._id } }
  );

  await User.deleteOne({ _id: user._id });

  res.json({ message: "User deleted" });
}

export async function listAssignableUsers(req, res) {
  const { teamId } = req.query;

  if (!teamId) {
    throw new AppError(400, "teamId is required");
  }

  const team = await ensureTeamAccess(req.user, teamId);
  if (!team) {
    throw new AppError(404, "Team not found");
  }

  const isTeamAdmin = team.admin.toString() === req.user._id.toString();
  if (req.user.role !== ROLES.SUPER_ADMIN && !isTeamAdmin) {
    throw new AppError(403, "Only team managers can manage members");
  }

  const users = await User.find({
    role: { $ne: ROLES.SUPER_ADMIN },
  })
    .select("-password")
    .sort({ name: 1 });

  const assignableUsers = users.map((user) => ({
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    teams: user.teams,
    isMember: team.members.some((memberId) => memberId.toString() === user._id.toString()),
  }));

  res.json({ users: assignableUsers });
}
