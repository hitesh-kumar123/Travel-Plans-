import { useState, useEffect, useCallback } from "react";
import AuthContext from "./AuthContext";
import { authApi } from "../services/api/authApi";
import { getErrorMessage } from "../services/api/client";
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem("packgo_user");
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(
    () => localStorage.getItem("packgo_token") || null,
  );
  const [loading, setLoading] = useState(true);

  // Sync token and user in storage
  const setAuthData = (newToken, newUser) => {
    if (newToken) {
      localStorage.setItem("packgo_token", newToken);
      setToken(newToken);
    } else {
      localStorage.removeItem("packgo_token");
      setToken(null);
    }

    if (newUser) {
      localStorage.setItem("packgo_user", JSON.stringify(newUser));
      setUser(newUser);
    } else {
      localStorage.removeItem("packgo_user");
      setUser(null);
    }
  };

  const logout = useCallback(() => {
    setAuthData(null, null);
  }, []);

  // Listen for global auth expired events
  useEffect(() => {
    const handleAuthExpired = () => {
      logout();
    };
    window.addEventListener("packgo_auth_expired", handleAuthExpired);
    return () =>
      window.removeEventListener("packgo_auth_expired", handleAuthExpired);
  }, [logout]);

  // Load and verify profile on initial mount
  const refreshProfile = useCallback(async () => {
    const currentToken = localStorage.getItem("packgo_token");
    if (!currentToken) {
      setLoading(false);
      return;
    }

    try {
      const res = await authApi.getProfile();
      if (res.data && currentToken === localStorage.getItem("packgo_token")) {
        setUser((prev) => {
          const updated = {
            ...prev,
            ...res.data,
            id: res.data._id || prev?.id,
          };
          localStorage.setItem("packgo_user", JSON.stringify(updated));
          return updated;
        });
      }
    } catch (err) {
      console.warn("Could not fetch current profile:", getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const resetPassword = async (token, password) => {
    const { data } = await authApi.resetPassword(token, { password });
    if (!data?.token || !data?.user)
      throw new Error("Could not complete password reset.");
    setAuthData(data.token, data.user);
  };
  const login = async (email, password) => {
    const res = await authApi.login({ email, password });
    if (res.data?.token && res.data?.user) {
      setAuthData(res.data.token, res.data.user);
      return res.data;
    }
    throw new Error("Invalid login response format");
  };

  const googleLogin = async (credential) => {
    const res = await authApi.googleAuth(credential);
    if (res.data?.token && res.data?.user) {
      setAuthData(res.data.token, res.data.user);
      return res.data;
    }
    throw new Error("Invalid response from authentication server.");
  };

  const register = async (name, email, password) => {
    const res = await authApi.register({ name, email, password });
    if (res.data?.token && res.data?.user) {
      setAuthData(res.data.token, res.data.user);
    }
    return res.data;
  };

  const updateUser = (updatedFields) => {
    setUser((prev) => {
      const updated = { ...prev, ...updatedFields };
      localStorage.setItem("packgo_user", JSON.stringify(updated));
      return updated;
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: !!token && !!user,
        login,
        googleLogin,
        register,
        resetPassword,
        logout,
        updateUser,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
