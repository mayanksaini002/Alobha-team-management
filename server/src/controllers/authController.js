import { User } from "../models/User.js";
import { createToken } from "../utils/token.js";
import { AppError } from "../utils/errors.js";
import { ROLES } from "../utils/constants.js";

function authPayload(user) {
  return {
    token: createToken(user),
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      teams: user.teams,
    },
  };
}

export async function getSetupStatus(req, res) {
  const userCount = await User.countDocuments();

  res.json({
    requiresSetup: userCount === 0,
  });
}

export async function register(req, res) {
  const { name, email, password } = req.body;
  const userCount = await User.countDocuments();

  if (userCount > 0) {
    throw new AppError(403, "Super admin setup is already complete");
  }

  const user = await User.create({
    name,
    email,
    password,
    role: ROLES.SUPER_ADMIN,
  });

  res.status(201).json(authPayload(user));
}

export async function login(req, res) {
  const { email, password } = req.body;

  const user = await User.findOne({ email });
  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }

  const validPassword = await user.comparePassword(password);
  if (!validPassword) {
    throw new AppError(401, "Invalid email or password");
  }

  res.json(authPayload(user));
}

export async function me(req, res) {
  res.json({ user: req.user });
}
