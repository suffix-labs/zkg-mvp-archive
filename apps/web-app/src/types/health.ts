// Health data and file upload types

export interface VCFFile {
  id: string;
  name: string;
  size: number;
  uploadDate: string;
  status: "uploading" | "processing" | "ready" | "failed";
  progress?: number;
  error?: string;
  sampleCount?: number;
  variantCount?: number;
}

export interface VCFUploadRequest {
  file: File;
  metadata?: {
    description?: string;
    sampleId?: string;
  };
}

export interface VCFUploadResponse {
  id: string;
  status: string;
  message?: string;
}

// Chat and LLM interaction types

export interface ChatMessage {
  id: string;
  content: string;
  role: "user" | "assistant";
  timestamp: string;
  fileContext?: string[]; // IDs of files this message references
}

export interface ChatSession {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
  activeFiles: string[]; // VCF file IDs that are available in this chat
}

export interface ChatRequest {
  message: string;
  sessionId?: string;
  fileIds?: string[];
}

export interface ChatResponse {
  message: ChatMessage;
  sessionId: string;
}

// UI State types

export interface UploadProgress {
  fileId: string;
  fileName: string;
  progress: number;
  status: "uploading" | "processing" | "completed" | "failed";
  error?: string;
}

export interface AppState {
  uploadedFiles: VCFFile[];
  chatSessions: ChatSession[];
  activeSession?: ChatSession;
  isUploading: boolean;
  uploadProgress: UploadProgress[];
}