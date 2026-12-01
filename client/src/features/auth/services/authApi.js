import { apiRequest } from "../../../services/apiClient.js";

export const registerUser = (userData) => {
  return apiRequest("/auth/register", {
    method: "POST",
    body: userData,
  });
};

export const loginUser = (credentials) => {
  return apiRequest("/auth/login", {
    method: "POST",
    body: credentials,
  });
};

export const logoutUser = () => {
  return apiRequest("/auth/logout", {
    method: "POST",
  });
};

export const getCurrentUser = (signal) => {
  return apiRequest("/auth/me", {
    method: "GET",
    signal,
  });
};
