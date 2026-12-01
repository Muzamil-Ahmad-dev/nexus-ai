
import User from "./user.model.js";
import { generateToken } from "../../utils/token.js";

const createAuthError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const sanitizeUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
});

export const registerUser = async ({ name, email, password }) => {
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw createAuthError("Email already registered", 409);
  }

  let user;

  try {
    user = await User.create({
      name,
      email,
      password,
    });
  } catch (error) {
    if (error.code === 11000) {
      throw createAuthError("Email already registered", 409);
    }

    throw error;
  }

  const token = generateToken(user._id);

  return {
    user: sanitizeUser(user),
    token,
  };
};

export const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email })
    .select("+password");

  if (!user || !user.isActive) {
    throw createAuthError("Invalid email or password", 401);
  }

  const isPasswordValid = await user.comparePassword(password);

  if (!isPasswordValid) {
    throw createAuthError("Invalid email or password", 401);
  }

  const token = generateToken(user._id);

  return {
    user: sanitizeUser(user),
    token,
  };
};

export const getCurrentUser = async (userId) => {
  const user = await User.findById(userId);

  if (!user || !user.isActive) {
    throw createAuthError("Unauthorized", 401);
  }

  return sanitizeUser(user);
};
