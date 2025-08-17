import { apiRequest, API_CONFIG } from "../utils/api";
import type {
  LoginRequest,
  RegisterRequest,
  User,
  AuthResponse,
  LoginResponse,
  RegisterResponse,
  AuthError,
} from "../types";

// Re-export types for consumers
export type {
  LoginRequest,
  RegisterRequest,
  User,
  AuthResponse,
  LoginResponse,
  RegisterResponse,
  AuthError,
};

// Authentication service class
export class AuthService {
  private tokenCache: {
    token: string | null;
    isExpired: boolean | null;
    lastChecked: number;
  } = {
    token: null,
    isExpired: null,
    lastChecked: 0,
  };

  // Cache validity duration (5 minutes)
  private readonly CACHE_DURATION = 5 * 60 * 1000;

  constructor() {
    // No need for baseUrl since we're using the API utility
  }

  /**
   * Authenticate user with email and password
   * @param credentials - User login credentials
   * @returns Promise with login response or throws error
   */
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    try {
      const data = await apiRequest<LoginResponse>(API_CONFIG.ENDPOINTS.LOGIN, {
        method: "POST",
        body: JSON.stringify(credentials),
      });

      // Store token in localStorage for persistence
      if (data.token) {
        localStorage.setItem("auth_token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
      }

      return data;
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error("Network error occurred during authentication");
    }
  }

  /**
   * Register a new user
   * @param userData - User registration data
   * @returns Promise with registration response or throws error
   */
  async register(userData: RegisterRequest): Promise<RegisterResponse> {
    try {
      const data = await apiRequest<RegisterResponse>(
        API_CONFIG.ENDPOINTS.REGISTER,
        {
          method: "POST",
          body: JSON.stringify(userData),
        },
      );

      // Store token in localStorage for persistence (auto-login after registration)
      if (data.token) {
        localStorage.setItem("auth_token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
      }

      return data;
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error("Network error occurred during registration");
    }
  }

  /**
   * Get stored authentication token
   * @returns JWT token or null if not found
   */
  getToken(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("auth_token");
  }

  /**
   * Get stored user data
   * @returns User object or null if not found
   */
  getUser(): User | null {
    if (typeof window === "undefined") return null;
    const userStr = localStorage.getItem("user");
    if (!userStr) return null;

    try {
      return JSON.parse(userStr);
    } catch {
      return null;
    }
  }

  /**
   * Check if token is expired by decoding JWT payload with caching
   * @param token - JWT token string
   * @returns boolean indicating if token is expired
   */
  private isTokenExpired(token: string): boolean {
    const now = Date.now();

    // Check if we have a valid cache for this token
    if (
      this.tokenCache.token === token &&
      this.tokenCache.isExpired !== null &&
      now - this.tokenCache.lastChecked < this.CACHE_DURATION
    ) {
      return this.tokenCache.isExpired;
    }

    // Parse token and update cache
    try {
      const parts = token.split(".");
      if (parts.length !== 3) {
        this.updateTokenCache(token, true, now);
        return true;
      }

      const payload = JSON.parse(atob(parts[1]));
      const currentTime = Math.floor(now / 1000);
      const isExpired = payload.exp ? payload.exp < currentTime : true;

      this.updateTokenCache(token, isExpired, now);
      return isExpired;
    } catch {
      this.updateTokenCache(token, true, now);
      return true;
    }
  }

  /**
   * Update token cache
   */
  private updateTokenCache(
    token: string,
    isExpired: boolean,
    timestamp: number,
  ): void {
    this.tokenCache = {
      token,
      isExpired,
      lastChecked: timestamp,
    };
  }

  /**
   * Check if user is authenticated with valid token
   * @returns boolean indicating authentication status
   */
  isAuthenticated(): boolean {
    const token = this.getToken();
    if (!token) return false;

    if (this.isTokenExpired(token)) {
      this.logout();
      return false;
    }

    return true;
  }

  /**
   * Logout user by clearing stored data
   */
  logout(): void {
    if (typeof window === "undefined") return;
    localStorage.removeItem("auth_token");
    localStorage.removeItem("user");
    // Clear token cache
    this.tokenCache = {
      token: null,
      isExpired: null,
      lastChecked: 0,
    };
  }

  /**
   * Get authorization header for API requests
   * @returns Authorization header object or empty object
   */
  getAuthHeaders(): Record<string, string> {
    const token = this.getToken();
    if (!token || this.isTokenExpired(token)) {
      this.logout();
      return {};
    }
    return { Authorization: `Bearer ${token}` };
  }
}

// Export singleton instance
export const authService = new AuthService();
