import { protectedApiRequest } from "../utils/api";
import { authService } from "./auth";
import { PDFProcessor } from "../utils/pdfProcessing";
import { TextProcessor } from "../utils/textProcessing";
import type {
  HealthDocument,
  VCFUploadRequest,
  TextDocumentUploadRequest,
  PDFUploadRequest,
  VCFUploadResponse,
  TextDocumentUploadResponse,
  PDFUploadResponse,
  ChatSession,
  ChatRequest,
  ChatResponse,
  TextProcessingResult,
  PDFProcessingResult,
  CSVProcessingResult,
  TXTProcessingResult,
} from "../types/health";

class HealthDataService {
  // File Operations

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

  async uploadTextDocument(request: TextDocumentUploadRequest): Promise<TextDocumentUploadResponse> {
    const formData = new FormData();
    formData.append("file", request.file);
    formData.append("documentType", request.documentType);
    
    if (request.metadata) {
      formData.append("metadata", JSON.stringify(request.metadata));
    }

    // Process document client-side for immediate feedback
    try {
      const filename = request.file.name.toLowerCase();
      let processingResult: TextProcessingResult;
      
      if (filename.endsWith('.pdf')) {
        processingResult = await PDFProcessor.extractTextFromPDF(request.file);
      } else if (filename.endsWith('.csv')) {
        processingResult = await TextProcessor.processCSV(request.file);
      } else if (filename.endsWith('.txt')) {
        processingResult = await TextProcessor.processTXT(request.file);
      } else {
        throw new Error('Unsupported file type');
      }
      
      formData.append("processingResult", JSON.stringify(processingResult));
    } catch (error) {
      console.warn("Client-side document processing failed, will rely on server-side processing:", error);
    }

    return protectedApiRequest(
      "/health/upload-document",
      {
        method: "POST",
        body: formData,
      },
      () => authService.getAuthHeaders()
    );
  }

  // Legacy method for compatibility
  async uploadPDFReport(request: PDFUploadRequest): Promise<PDFUploadResponse> {
    return this.uploadTextDocument(request);
  }

  async getUploadedFiles(): Promise<HealthDocument[]> {
    try {
      const response: { files: HealthDocument[] } = await protectedApiRequest(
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

  async getFileDetails(fileId: string): Promise<HealthDocument> {
    try {
      const response: { file: HealthDocument } = await protectedApiRequest(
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

  async validatePDFFile(file: File): Promise<{ valid: boolean; error?: string }> {
    return PDFProcessor.validatePDF(file);
  }

  async validateTextFile(file: File): Promise<{ valid: boolean; error?: string; fileType?: 'csv' | 'txt' }> {
    return TextProcessor.validateTextFile(file);
  }

  async validateHealthDocument(file: File): Promise<{ valid: boolean; error?: string; fileType?: 'vcf' | 'pdf' | 'csv' | 'txt' }> {
    const filename = file.name.toLowerCase();
    
    if (filename.endsWith('.vcf') || filename.endsWith('.vcf.gz')) {
      const result = this.validateVCFFile(file);
      return { ...result, fileType: 'vcf' };
    }
    
    if (filename.endsWith('.pdf')) {
      const result = await this.validatePDFFile(file);
      return { ...result, fileType: 'pdf' };
    }
    
    if (filename.endsWith('.csv') || filename.endsWith('.txt')) {
      const result = await this.validateTextFile(file);
      return { ...result };
    }

    return { 
      valid: false, 
      error: "File must be VCF (.vcf, .vcf.gz), PDF (.pdf), CSV (.csv), or TXT (.txt)" 
    };
  }

  // Document processing utilities

  async processTextDocument(file: File): Promise<TextProcessingResult> {
    const filename = file.name.toLowerCase();
    
    if (filename.endsWith('.pdf')) {
      return PDFProcessor.extractTextFromPDF(file);
    } else if (filename.endsWith('.csv')) {
      return TextProcessor.processCSV(file);
    } else if (filename.endsWith('.txt')) {
      return TextProcessor.processTXT(file);
    }
    
    throw new Error('Unsupported file type for text processing');
  }

  async generatePDFPreview(file: File): Promise<string> {
    return PDFProcessor.generatePreviewUrl(file);
  }

  detectDocumentType(text: string, filename: string, fileType?: 'pdf' | 'csv' | 'txt'): string {
    if (!fileType) {
      const lower = filename.toLowerCase();
      if (lower.endsWith('.pdf')) fileType = 'pdf';
      else if (lower.endsWith('.csv')) fileType = 'csv';
      else if (lower.endsWith('.txt')) fileType = 'txt';
      else return 'other';
    }
    
    if (fileType === 'pdf') {
      return PDFProcessor.detectDocumentType(text, filename);
    } else if (fileType === 'csv' || fileType === 'txt') {
      return TextProcessor.detectDocumentType(text, filename, fileType);
    }
    
    return 'other';
  }

  // Legacy PDF-specific methods for compatibility
  async processPDFFile(file: File): Promise<PDFProcessingResult> {
    return PDFProcessor.extractTextFromPDF(file);
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // Additional text processing methods
  async processCSVFile(file: File): Promise<CSVProcessingResult> {
    return TextProcessor.processCSV(file);
  }

  async processTXTFile(file: File): Promise<TXTProcessingResult> {
    return TextProcessor.processTXT(file);
  }
}

export const healthDataService = new HealthDataService();