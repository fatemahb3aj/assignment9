import { createContext, useContext, useState, useEffect } from "react";
import * as authApi from "../api/auth.js";
import { setToken, setUnauthorizedHandler } from "../api/request.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    return JSON.parse(localStorage.getItem("user") || "null");
  });

  const [token, updateToken] = useState(() => {
    return localStorage.getItem("token");
  });

  const [message, setMessage] = useState("");

  async function login(email, password) {
    const result = await authApi.login(email, password);

    localStorage.setItem("token", result.token);
    localStorage.setItem("user", JSON.stringify(result.user));

    setToken(result.token);
    updateToken(result.token);
    setUser(result.user);
    setMessage("");
  }

  async function register(email, password) {
    await authApi.register(email, password);
    await login(email, password);
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setToken(null);
    updateToken(null);
    setUser(null);
    setMessage("");
  }

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
      setMessage("Your session has expired. Please log in again.");
    });

    if (localStorage.getItem("token")) {
  authApi.getMe()
    .then((currentUser) => {
      localStorage.setItem("user", JSON.stringify(currentUser));
      setUser(currentUser);
    })
    .catch(() => {
      // Authentication errors are handled by request.js
    });
}

    return () => setUnauthorizedHandler(null);
  }, []);

  return (
    <AuthContext.Provider value={{
      user,
      token,
      message,
      login,
      register,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}