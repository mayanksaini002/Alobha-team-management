import { Task } from "../models/Task.js";
import { ROLES } from "../utils/constants.js";
import { AppError } from "../utils/errors.js";
import { ensureAssignableUser, ensureTeamAccess } from "../services/access.js";

export async function listTasks(req, res) {
  const {
    teamId,
    search = "",
    status,
    priority,
    assignedTo,
    sortBy = "createdAt",
    order = "desc",
    page = 1,
    limit = 10,
  } = req.query;

  if (!teamId) {
    throw new AppError(400, "teamId is required");
  }

  const team = await ensureTeamAccess(req.user, teamId);
  if (!team) {
    throw new AppError(404, "Team not found");
  }

  const query = {
    team: teamId,
    isDeleted: false,
  };

  if (search) {
    query.$or = [
      { title: { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } },
    ];
  }

  if (status) {
    query.status = status;
  }

  if (priority) {
    query.priority = priority;
  }

  if (assignedTo) {
    query.assignedTo = assignedTo;
  }

  const numericPage = Number(page);
  const numericLimit = Number(limit);
  const sortDirection = order === "asc" ? 1 : -1;

  const [tasks, total] = await Promise.all([
    Task.find(query)
      .populate("assignedTo", "name email role")
      .populate("createdBy", "name email")
      .sort({ [sortBy]: sortDirection })
      .skip((numericPage - 1) * numericLimit)
      .limit(numericLimit),
    Task.countDocuments(query),
  ]);

  res.json({
    tasks,
    pagination: {
      total,
      page: numericPage,
      limit: numericLimit,
      pages: Math.ceil(total / numericLimit),
    },
  });
}

export async function createTask(req, res) {
  const { title, description, status, priority, dueDate, teamId, assignedTo } = req.body;
  const team = await ensureTeamAccess(req.user, teamId);

  if (!team) {
    throw new AppError(404, "Team not found");
  }

  if (
    req.user.role === ROLES.TEAM_MEMBER &&
    team.admin.toString() !== req.user._id.toString()
  ) {
    throw new AppError(403, "Only admins can create tasks");
  }

  await ensureAssignableUser(teamId, assignedTo);

  const task = await Task.create({
    title,
    description,
    status,
    priority,
    dueDate,
    team: teamId,
    assignedTo,
    createdBy: req.user._id,
  });

  const populatedTask = await Task.findById(task._id)
    .populate("assignedTo", "name email role")
    .populate("createdBy", "name email");

  res.status(201).json({ task: populatedTask });
}

export async function updateTask(req, res) {
  const { taskId } = req.params;
  const task = await Task.findOne({ _id: taskId, isDeleted: false });

  if (!task) {
    throw new AppError(404, "Task not found");
  }

  const team = await ensureTeamAccess(req.user, task.team);
  if (!team) {
    throw new AppError(404, "Team not found");
  }

  const isTeamAdmin = team.admin.toString() === req.user._id.toString();
  const isAssignee = task.assignedTo.toString() === req.user._id.toString();

  if (req.user.role === ROLES.TEAM_MEMBER && !isAssignee) {
    throw new AppError(403, "You can only update tasks assigned to you");
  }

  const { title, description, status, priority, dueDate, assignedTo } = req.body;

  if (assignedTo && assignedTo !== task.assignedTo.toString()) {
    if (req.user.role === ROLES.TEAM_MEMBER && !isTeamAdmin) {
      throw new AppError(403, "Only admins can reassign tasks");
    }

    await ensureAssignableUser(task.team, assignedTo);
    task.assignedTo = assignedTo;
  }

  if (title !== undefined) task.title = title;
  if (description !== undefined) task.description = description;
  if (status !== undefined) task.status = status;
  if (priority !== undefined) task.priority = priority;
  if (dueDate !== undefined) task.dueDate = dueDate;

  await task.save();

  const populatedTask = await Task.findById(task._id)
    .populate("assignedTo", "name email role")
    .populate("createdBy", "name email");

  res.json({ task: populatedTask });
}

export async function deleteTask(req, res) {
  const { taskId } = req.params;
  const task = await Task.findOne({ _id: taskId, isDeleted: false });

  if (!task) {
    throw new AppError(404, "Task not found");
  }

  const team = await ensureTeamAccess(req.user, task.team);
  if (!team) {
    throw new AppError(404, "Team not found");
  }

  const isTeamAdmin = team.admin.toString() === req.user._id.toString();
  const isSuperAdmin = req.user.role === ROLES.SUPER_ADMIN;

  if (!isTeamAdmin && !isSuperAdmin) {
    throw new AppError(403, "Only admins can delete tasks");
  }

  task.isDeleted = true;
  await task.save();

  res.json({ message: "Task deleted" });
}
