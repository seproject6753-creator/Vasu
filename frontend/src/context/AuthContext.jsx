import React, { createContext, useContext, useMemo, useState, useEffect } from "react";

const AuthContext = createContext(null);

const STORAGE_KEY = "stonks_jwt";

function decodeJwt(token) {
  try {
    const [, payload] = token.split(".");
    return JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_KEY));
  const [user, setUser] = useState(null);

  useEffect(() => {
    if (!token) return setUser(null);
    const payload = decodeJwt(token);
    if (!payload || (payload.exp && Date.now() / 1000 > payload.exp)) {
      localStorage.removeItem(STORAGE_KEY);
      setToken(null);
      setUser(null);
    } else {
      setUser({ email: payload.email, id: payload.id });
    }
  }, [token]);

  const value = useMemo(
    () => ({
      token,
      user,
      loginWithToken: (t) => {
        setToken(t);
        localStorage.setItem(STORAGE_KEY, t);
      },
      logout: () => {
        setToken(null);
        setUser(null);
        localStorage.removeItem(STORAGE_KEY);
      },
      authHeader: () => (token ? { Authorization: `Bearer ${token}` } : {}),
    }),
    [token, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
