
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  registerUser,
  loginUser,
  logoutUser,
  getCurrentUser,
} from "../services/authApi";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const restoreSession = async () => {
      try {
        const data = await getCurrentUser(controller.signal);

        if (!controller.signal.aborted) {
          setUser(data.user);
        }
      } catch (error) {
        if (controller.signal.aborted) return;

        setUser(null);

        if (error.status !== 401) {
          setSessionError(
            "Unable to connect to the authentication server."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    restoreSession();

    return () => controller.abort();
  }, []);

  const register = async (userData) => {
    const data = await registerUser(userData);

    setUser(data.user);
    setSessionError("");

    return data.user;
  };

  const login = async (credentials) => {
    const data = await loginUser(credentials);

    setUser(data.user);
    setSessionError("");

    return data.user;
  };

  const logout = async () => {
    await logoutUser();

    setUser(null);
    setSessionError("");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        sessionError,
        isAuthenticated: Boolean(user),
        register,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
};
