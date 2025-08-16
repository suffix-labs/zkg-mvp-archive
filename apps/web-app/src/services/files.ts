import { protectedApiRequest } from "../utils/api";
import { authService } from "./auth";

export interface UploadedFile {
  id: string;
  filename: string;
  size: number;
  url: string;
  spaces_key: string;
}

export interface UserFile {
  id: string;
  user_id: string;
  filename: string;
  original_name: string;
  content_type: string;
  size: number;
  spaces_key: string;
  spaces_url: string;
  uploaded_at: string;
  updated_at: string;
}

export interface FileListResponse {
  files: UserFile[];
  total: number;
}

export interface PresignedUploadRequest {
  filename: string;
  content_type: string;
  size: number;
}

export interface PresignedUploadResponse {
  upload_url: string;
  spaces_key: string;
  expires_at: string;
}

export const filesService = {
  /**
   * Upload a file using multipart form data
   */
  async uploadFile(file: File): Promise<UploadedFile> {
    const formData = new FormData();
    formData.append("file", file);

    const response = await protectedApiRequest<{
      data: UploadedFile;
      message: string;
      success: boolean;
    }>(
      "/files/upload",
      {
        method: "POST",
        body: formData,
      },
      () => authService.getAuthHeaders(),
    );

    return response.data;
  },

  /**
   * Get a presigned URL for direct upload to Spaces
   */
  async getPresignedUploadURL(
    request: PresignedUploadRequest,
  ): Promise<PresignedUploadResponse> {
    const response = await protectedApiRequest<{
      data: PresignedUploadResponse;
      message: string;
      success: boolean;
    }>(
      "/files/presigned-upload",
      {
        method: "POST",
        body: JSON.stringify(request),
      },
      () => authService.getAuthHeaders(),
    );

    return response.data;
  },

  /**
   * List all files in the user's knowledge store
   */
  async listFiles(): Promise<FileListResponse> {
    const response = await protectedApiRequest<{
      data: FileListResponse;
      message: string;
      success: boolean;
    }>(
      "/files/list",
      {
        method: "GET",
      },
      () => authService.getAuthHeaders(),
    );

    return response.data;
  },

  /**
   * Delete a file from the user's knowledge store
   */
  async deleteFile(filename: string): Promise<void> {
    await protectedApiRequest<{
      message: string;
      success: boolean;
    }>(
      `/files/${encodeURIComponent(filename)}`,
      {
        method: "DELETE",
      },
      () => authService.getAuthHeaders(),
    );
  },

  /**
   * Download a file from the user's knowledge store
   */
  async downloadFile(filename: string): Promise<Blob> {
    const authHeaders = authService.getAuthHeaders();
    const response = await fetch(`/files/${encodeURIComponent(filename)}`, {
      method: "GET",
      headers: authHeaders,
    });

    if (!response.ok) {
      throw new Error(`Failed to download file: ${response.statusText}`);
    }

    return response.blob();
  },
};
