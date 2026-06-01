import React, { createContext, useContext, useEffect, useState } from "react";
import { api } from "./lib/api";
import LoginPage from "./pages/LoginPage";
import AdminDashboard from "./pages/AdminDashboard";
import MemberDashboard from "./pages/MemberDashboard";

type AuthState = {
  loading: boolean;
  authenticated: boolean;
  role: "admin" | "member" | null;
  memberId?: number;
  memberName?: string;
};

type AuthContextType = AuthState & {
  refresh: () => void;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  loading: true,
  authenticated: false,
  role: null,
  refresh: () => {},
  logout: async () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

export default function App() {
  const [auth, setAuth] = useState<AuthState>({ loading: true, authenticated: false, role: null });

  const refresh = async () => {
    try {
      const me = await api.me();
      if (me.authenticated && me.role) {
        setAuth({
          loading: false,
          authenticated: true,
          role: me.role as "admin" | "member",
          memberId: me.memberId,
          memberName: me.name,
        });
      } else {
        setAuth({ loading: false, authenticated: false, role: null });
      }
    } catch {
      setAuth({ loading: false, authenticated: false, role: null });
    }
  };

  const logout = async () => {
    await api.logout();
    setAuth({ loading: false, authenticated: false, role: null });
  };

  useEffect(() => {
    refresh();
  }, []);

  if (auth.loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f0f2f5" }}>
        <div style={{ color: "#6b7280", fontSize: "0.9rem" }}>読み込み中...</div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ ...auth, refresh, logout }}>
      {!auth.authenticated ? (
        <LoginPage />
      ) : auth.role === "admin" ? (
        <AdminDashboard />
      ) : (
        <MemberDashboard />
      )}
    </AuthContext.Provider>
  );
}
