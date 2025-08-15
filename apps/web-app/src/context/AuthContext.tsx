import React, { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { authService } from "../services/auth";
import { useToastContext } from "./ToastContext";
import type { User, LoginRequest, RegisterRequest } from "../types";
import type { AuthContextType } from "./AuthContext.types";
import { AuthContext } from "./createAuthContext";

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const queryClient = useQueryClient();
  const toast = useToastContext();

  // Login mutation
  const loginMutation = useMutation({
    mutationFn: (credentials: LoginRequest) => authService.login(credentials),
    onSuccess: (data) => {
      setUser(data.user);
      // Invalidate any cached queries that depend on auth state
      queryClient.invalidateQueries({ queryKey: ["user"] });
      toast.success(
        "Welcome back!",
        `Logged in as ${data.user.name || data.user.email}`,
      );
    },
    onError: (error) => {
      console.error("Login failed:", error);
      const message =
        error instanceof Error
          ? error.message
          : "Login failed. Please try again.";
      toast.error("Login Failed", message);
    },
  });

  // Register mutation
  const registerMutation = useMutation({
    mutationFn: (userData: RegisterRequest) => authService.register(userData),
    onSuccess: (data) => {
      setUser(data.user);
      // Invalidate any cached queries that depend on auth state
      queryClient.invalidateQueries({ queryKey: ["user"] });
      toast.success(
        "Account Created!",
        `Welcome to ZKGenomics, ${data.user.name || data.user.email}`,
      );
    },
    onError: (error) => {
      console.error("Registration failed:", error);
      const message =
        error instanceof Error
          ? error.message
          : "Registration failed. Please try again.";
      toast.error("Registration Failed", message);
    },
  });

  useEffect(() => {
    // Check if user is logged in on app start
    const checkAuth = () => {
      const storedUser = authService.getUser();
      if (storedUser && authService.isAuthenticated()) {
        setUser(storedUser);
      } else {
        // Clear user state if token is expired or invalid
        setUser(null);
      }
      setIsLoading(false);
    };

    checkAuth();
  }, []);

  useEffect(() => {
    // Set up periodic token validation (every 15 minutes)
    const tokenCheckInterval = setInterval(
      () => {
        if (user && !authService.isAuthenticated()) {
          setUser(null);
          queryClient.clear();
        }
      },
      15 * 60 * 1000,
    );

    return () => clearInterval(tokenCheckInterval);
  }, [user, queryClient]);

  const logout = () => {
    authService.logout();
    setUser(null);
    // Clear all cached queries on logout
    queryClient.clear();
  };

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    loginMutation,
    registerMutation,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
