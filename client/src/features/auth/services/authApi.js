
const API_URL = import.meta.env.VITE_API_URL;

const authRequest = async (endpoint, options = {}) => {
  const response = await fetch(`${API_URL}/auth${endpoint}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    const error = new Error(
      data.errors?.[0]?.message ||
      data.message ||
      "Authentication request failed"
    );

    error.status = response.status;

    throw error;
  }

  return data;
};

export const registerUser = (userData) => {
  return authRequest("/register", {
    method: "POST",
    body: JSON.stringify(userData),
  });
};

export const loginUser = (credentials) => {
  return authRequest("/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
};

export const logoutUser = () => {
  return authRequest("/logout", {
    method: "POST",
  });
};

export const getCurrentUser = (signal) => {
  return authRequest("/me", {
    method: "GET",
    signal,
  });
};
