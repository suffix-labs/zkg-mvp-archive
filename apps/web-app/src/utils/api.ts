const getApiBaseUrl = (): string => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }

  return "http://localhost:8080";
};

export const API_CONFIG = {
  BASE_URL: getApiBaseUrl(),
  ENDPOINTS: {
    LOGIN: "/auth/login",
    REGISTER: "/auth/register",
    LOGOUT: "/auth/logout",
    USER: "/auth/user",
    SUBMIT_QUERY: "/genomic/submit",
    GET_QUERIES: "/genomic/queries",
    UPLOAD_PROOF: "/proof/upload",
    GET_PROOF_STATUS: "/proof/{id}/status",
    GET_USER_PROOFS: "/proof/user",
    DELETE_PROOF: "/proof/{id}",
    RETRY_PROOF: "/proof/{id}/retry",
    GET_API_KEY: "/auth/api-key",
    // File management endpoints
    UPLOAD_FILE: "/api/files/upload",
    LIST_FILES: "/api/files/list",
    DELETE_FILE: "/api/files/{filename}",
    GET_FILE: "/api/files/{filename}",
    PRESIGNED_UPLOAD: "/api/files/presigned-upload",
  },
  HEADERS: {
    "Content-Type": "application/json",
  },
};

export class ApiError extends Error {
  public statusCode?: number;
  public code?: string;

  constructor(message: string, statusCode?: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.code = code;
  }

  get isNetworkError(): boolean {
    return !this.statusCode;
  }

  get isAuthError(): boolean {
    return this.statusCode === 401 || this.statusCode === 403;
  }

  get isServerError(): boolean {
    return this.statusCode ? this.statusCode >= 500 : false;
  }

  get isClientError(): boolean {
    return this.statusCode
      ? this.statusCode >= 400 && this.statusCode < 500
      : false;
  }
}

/**
 * Generic API request function with error handling
 * @param endpoint - API endpoint (relative to base URL)
 * @param options - Fetch options
 * @returns Promise with parsed JSON response
 */
export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const url = `${API_CONFIG.BASE_URL.replace(/\/$/, "")}${endpoint}`;

  const config: RequestInit = {
    headers: {
      ...API_CONFIG.HEADERS,
      ...options.headers,
    },
    ...options,
  };

  try {
    const response = await fetch(url, config);

    // Handle HTTP errors
    if (!response.ok) {
      let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
      let errorCode: string | undefined;
      let errorData: unknown = null;

      try {
        const errorBody = await response.text();
        if (errorBody) {
          try {
            errorData = JSON.parse(errorBody);
            if (typeof errorData === "object" && errorData !== null) {
              const errorObj = errorData as Record<string, unknown>;
              errorMessage =
                (errorObj.message as string) ||
                (errorObj.error as string) ||
                errorMessage;
              errorCode = errorObj.code as string;
            }
          } catch {
            errorMessage = errorBody || errorMessage;
          }
        }
      } catch {
        // If we can't read the error body, use the default message
      }

      // Provide user-friendly error messages based on status code
      if (response.status === 401) {
        errorMessage = "Your session has expired. Please log in again.";
      } else if (response.status === 403) {
        errorMessage = "You don't have permission to access this resource.";
      } else if (response.status === 404) {
        errorMessage = "The requested resource was not found.";
      } else if (response.status === 429) {
        errorMessage = "Too many requests. Please wait a moment and try again.";
      } else if (response.status >= 500) {
        errorMessage = "Server error. Please try again later.";
      }

      throw new ApiError(errorMessage, response.status, errorCode);
    }

    // Handle empty responses
    const contentType = response.headers.get("content-type");
    if (!contentType || !contentType.includes("application/json")) {
      return {} as T;
    }

    const data = await response.json();
    return data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    // Network or other errors
    if (error instanceof TypeError && error.message.includes("fetch")) {
      throw new ApiError(
        "Unable to connect to the server. Please check your internet connection and try again.",
      );
    }

    throw new ApiError(
      error instanceof Error ? error.message : "An unexpected error occurred",
    );
  }
}

/**
 * Protected API request function that automatically includes auth headers
 * @param endpoint - API endpoint (relative to base URL)
 * @param options - Fetch options (auth headers will be automatically added)
 * @returns Promise with parsed JSON response
 */
export async function protectedApiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
  getAuthHeaders?: () => Record<string, string>,
): Promise<T> {
  // Accept auth headers as a parameter to avoid circular dependencies
  const authHeaders = getAuthHeaders ? getAuthHeaders() : {};

  const config: RequestInit = {
    ...options,
    headers: {
      ...options.headers,
      ...authHeaders,
    },
  };

  return apiRequest<T>(endpoint, config);
}
