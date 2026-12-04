import React, { createContext, useContext, useEffect, useState } from "react";

type UserRole = "user" | "admin" | null;

type AuthContextType = {
  userRole: UserRole;
  login: (role: Exclude<UserRole, null>) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [userRole, setUserRole] = useState<UserRole>(() => {
    const savedRole = localStorage.getItem("role");
    return savedRole === "user" || savedRole === "admin" ? savedRole : null;
  });

  useEffect(() => {
    if (userRole) {
      localStorage.setItem("role", userRole);
    } else {
      localStorage.removeItem("role");
    }
  }, [userRole]);

  const login = (role: Exclude<UserRole, null>) => {
    setUserRole(role);
  };

  const logout = () => {
    setUserRole(null);
    localStorage.removeItem("token");
    localStorage.removeItem("role");
  };

  return (
    <AuthContext.Provider value={{ userRole, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}