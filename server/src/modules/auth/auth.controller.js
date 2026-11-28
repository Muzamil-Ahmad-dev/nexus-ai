
import {
  registerUser,
  loginUser,
  getCurrentUser,
} from "./auth.service.js";

import {
  registerSchema,
  loginSchema,
} from "../../schemas/auth.schema.js";

import {
  setAuthCookie,
  clearAuthCookie,
} from "../../utils/token.js";

const sendValidationError = (res, validation) => {
  return res.status(400).json({
    success: false,
    message: "Validation failed",
    errors: validation.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    })),
  });
};

const handleAuthError = (res, error) => {
  const statusCode = error.statusCode || 500;

  if (statusCode === 500) {
    console.error("Authentication error:", error.message);
  }

  return res.status(statusCode).json({
    success: false,
    message:
      statusCode === 500
        ? "Authentication failed"
        : error.message,
  });
};

export const register = async (req, res) => {
  const validation = registerSchema.safeParse(req.body);

  if (!validation.success) {
    return sendValidationError(res, validation);
  }

  try {
    const { user, token } = await registerUser(validation.data);

    setAuthCookie(res, token);

    return res.status(201).json({
      success: true,
      message: "Registration successful",
      user,
    });
  } catch (error) {
    return handleAuthError(res, error);
  }
};

export const login = async (req, res) => {
  const validation = loginSchema.safeParse(req.body);

  if (!validation.success) {
    return sendValidationError(res, validation);
  }

  try {
    const { user, token } = await loginUser(validation.data);

    setAuthCookie(res, token);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      user,
    });
  } catch (error) {
    return handleAuthError(res, error);
  }
};

export const logout = (req, res) => {
  clearAuthCookie(res);

  return res.status(200).json({
    success: true,
    message: "Logout successful",
  });
};

export const me = async (req, res) => {
  try {
    const user = await getCurrentUser(req.user.id);

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    return handleAuthError(res, error);
  }
};
