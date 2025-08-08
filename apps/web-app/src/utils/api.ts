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
  },
  HEADERS: {
    "Content-Type": "application/json",
  },
};

export class ApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ApiError";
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
            }
          } catch {
            errorMessage = errorBody || errorMessage;
          }
        }
      } catch {
        // If we can't read the error body, use the default message
      }

      throw new ApiError(errorMessage);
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
