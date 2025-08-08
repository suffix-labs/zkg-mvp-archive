import { protectedApiRequest } from "../utils/api";
import { authService } from "./auth";
import type {
  VCFFile,
  VCFUploadRequest,
  VCFUploadResponse,
  ChatSession,
  ChatRequest,
  ChatResponse,
} from "../types/health";

class HealthDataService {
  // VCF File Operations

  async uploadVCFFile(request: VCFUploadRequest): Promise<VCFUploadResponse> {
    const formData = new FormData();
    formData.append("file", request.file);
    
    if (request.metadata) {
      formData.append("metadata", JSON.stringify(request.metadata));
    }

    return protectedApiRequest(
      "/health/upload-vcf",
      {
        method: "POST",
        body: formData,
      },
      () => authService.getAuthHeaders()
    );
  }

  async getUploadedFiles(): Promise<VCFFile[]> {
    try {
      const response: { files: VCFFile[] } = await protectedApiRequest(
        "/health/files",
        {
          method: "GET",
        },
        () => authService.getAuthHeaders()
      );
      return response.files || [];
    } catch (error) {
      console.error("Error fetching uploaded files:", error);
      throw error;
    }
  }

  async getFileDetails(fileId: string): Promise<VCFFile> {
    try {
      const response: { file: VCFFile } = await protectedApiRequest(
        `/health/files/${fileId}`,
        {
          method: "GET",
        },
        () => authService.getAuthHeaders()
      );
      return response.file;
    } catch (error) {
      console.error("Error fetching file details:", error);
      throw error;
    }
  }

  async deleteFile(fileId: string): Promise<void> {
    try {
      await protectedApiRequest(
        `/health/files/${fileId}`,
        {
          method: "DELETE",
        },
        () => authService.getAuthHeaders()
      );
    } catch (error) {
      console.error("Error deleting file:", error);
      throw error;
    }
  }

  // Chat Operations

  async getChatSessions(): Promise<ChatSession[]> {
    try {
      const response: { sessions: ChatSession[] } = await protectedApiRequest(
        "/health/chat/sessions",
        {
          method: "GET",
        },
        () => authService.getAuthHeaders()
      );
      return response.sessions || [];
    } catch (error) {
      console.error("Error fetching chat sessions:", error);
      throw error;
    }
  }

  async createChatSession(name: string, fileIds: string[] = []): Promise<ChatSession> {
    try {
      const response: { session: ChatSession } = await protectedApiRequest(
        "/health/chat/sessions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ name, fileIds }),
        },
        () => authService.getAuthHeaders()
      );
      return response.session;
    } catch (error) {
      console.error("Error creating chat session:", error);
      throw error;
    }
  }

  async sendChatMessage(request: ChatRequest): Promise<ChatResponse> {
    try {
      const response: ChatResponse = await protectedApiRequest(
        "/health/chat/message",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(request),
        },
        () => authService.getAuthHeaders()
      );
      return response;
    } catch (error) {
      console.error("Error sending chat message:", error);
      throw error;
    }
  }

  async getChatSession(sessionId: string): Promise<ChatSession> {
    try {
      const response: { session: ChatSession } = await protectedApiRequest(
        `/health/chat/sessions/${sessionId}`,
        {
          method: "GET",
        },
        () => authService.getAuthHeaders()
      );
      return response.session;
    } catch (error) {
      console.error("Error fetching chat session:", error);
      throw error;
    }
  }

  async deleteChatSession(sessionId: string): Promise<void> {
    try {
      await protectedApiRequest(
        `/health/chat/sessions/${sessionId}`,
        {
          method: "DELETE",
        },
        () => authService.getAuthHeaders()
      );
    } catch (error) {
      console.error("Error deleting chat session:", error);
      throw error;
    }
  }

  // File validation utilities

  validateVCFFile(file: File): { valid: boolean; error?: string } {
    const maxSize = 100 * 1024 * 1024; // 100MB
    const allowedExtensions = ['.vcf', '.vcf.gz'];

    if (file.size > maxSize) {
      return { valid: false, error: "File size exceeds 100MB limit" };
    }

    const hasValidExtension = allowedExtensions.some(ext => 
      file.name.toLowerCase().endsWith(ext)
    );

    if (!hasValidExtension) {
      return { valid: false, error: "File must be a .vcf or .vcf.gz file" };
    }

    return { valid: true };
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}

export const healthDataService = new HealthDataService();