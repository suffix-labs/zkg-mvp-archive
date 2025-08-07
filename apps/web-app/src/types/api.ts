export interface ApiConfig {
  BASE_URL: string;
  ENDPOINTS: {
    LOGIN: string;
    REGISTER: string;
    LOGOUT: string;
    USER: string;
    SUBMIT_QUERY: string;
    GET_QUERIES: string;
    UPLOAD_PROOF: string;
    GET_PROOF_STATUS: string;
    GET_USER_PROOFS: string;
    DELETE_PROOF: string;
    RETRY_PROOF: string;
    GET_API_KEY: string;
  };
  HEADERS: Record<string, string>;
}

export class ApiError extends Error {
  status?: number;
  
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export interface ApiResponse<T = unknown> {
  data?: T;
  status: string;
  message?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  count: number;
  page?: number;
  limit?: number;
  total_pages?: number;
}