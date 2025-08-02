import { useMutation } from "@tanstack/react-query";
import type {
  User,
  LoginRequest,
  RegisterRequest,
  LoginResponse,
  RegisterResponse,
} from "../services/auth";

export interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  loginMutation: ReturnType<
    typeof useMutation<LoginResponse, Error, LoginRequest>
  >;
  registerMutation: ReturnType<
    typeof useMutation<RegisterResponse, Error, RegisterRequest>
  >;
  logout: () => void;
}
