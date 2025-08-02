import { protectedApiRequest } from "../utils/api";
import { authService } from "./auth";

// Interface definitions for proof service
export interface ProofUpload {
  id: string;
  dataset_name: string;
  upload_date: string;
  status: "generating" | "uploading" | "processing" | "uploaded" | "failed";
  query_count?: number;
  file_size?: number;
  proof_hash?: string;
  progress?: number;
}

export interface ProofUploadRequest {
  dataset_name: string;
  proof_data: string;
  metadata?: {
    sample_count?: number;
    data_type?: string;
    description?: string;
  };
}

export interface ProofUploadResponse {
  id: string;
  status: string;
  upload_url?: string;
}

export interface ProofStatusResponse {
  id: string;
  status: string;
  progress: number;
  message?: string;
  query_count?: number;
}

class ProofService {
  // Upload a proof
  async uploadProof(request: ProofUploadRequest): Promise<ProofUploadResponse> {
    return protectedApiRequest(
      "/proof/upload",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(request),
      },
      () => authService.getAuthHeaders(),
    );
  }

  // Get proof upload status
  async getProofStatus(proofId: string): Promise<ProofStatusResponse> {
    return protectedApiRequest(
      `/proof/${proofId}/status`,
      {
        method: "GET",
      },
      () => authService.getAuthHeaders(),
    );
  }

  // Get user's uploaded proofs
  async getUserProofs(): Promise<ProofUpload[]> {
    return protectedApiRequest(
      "/proof/user",
      {
        method: "GET",
      },
      () => authService.getAuthHeaders(),
    );
  }

  // Delete a proof
  async deleteProof(proofId: string): Promise<void> {
    await protectedApiRequest(
      `/proof/${proofId}`,
      {
        method: "DELETE",
      },
      () => authService.getAuthHeaders(),
    );
  }

  // Get proof details
  async getProofDetails(proofId: string): Promise<ProofUpload> {
    return protectedApiRequest(
      `/proof/${proofId}`,
      {
        method: "GET",
      },
      () => authService.getAuthHeaders(),
    );
  }

  // Retry failed proof upload
  async retryProofUpload(proofId: string): Promise<ProofUploadResponse> {
    return protectedApiRequest(
      `/proof/${proofId}/retry`,
      {
        method: "POST",
      },
      () => authService.getAuthHeaders(),
    );
  }

  // Get API key for CLI usage
  async getApiKey(): Promise<{ api_key: string }> {
    return protectedApiRequest(
      "/auth/api-key",
      {
        method: "GET",
      },
      () => authService.getAuthHeaders(),
    );
  }

  // Generate new API key
  async generateApiKey(): Promise<{ api_key: string }> {
    return protectedApiRequest(
      "/auth/api-key",
      {
        method: "POST",
      },
      () => authService.getAuthHeaders(),
    );
  }
}

export const proofService = new ProofService();
