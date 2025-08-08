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
  fileType: "vcf";
}

// Base interface for all text-based documents
interface BaseTextDocument {
  id: string;
  name: string;
  size: number;
  uploadDate: string;
  status: "uploading" | "processing" | "extracting" | "ready" | "failed";
  progress?: number;
  error?: string;
  documentType:
    | "lab_report"
    | "imaging"
    | "clinical_notes"
    | "genetic_test"
    | "pathology"
    | "dataset"
    | "notes"
    | "other";
  extractedText?: string;
  textLength?: number;
}

export interface PDFReport extends BaseTextDocument {
  fileType: "pdf";
  pageCount?: number;
  previewUrl?: string;
  ocrRequired?: boolean;
  isTextBased?: boolean;
}

export interface CSVFile extends BaseTextDocument {
  fileType: "csv";
  rowCount?: number;
  columnCount?: number;
  headers?: string[];
  delimiter?: string;
}

export interface TXTFile extends BaseTextDocument {
  fileType: "txt";
  lineCount?: number;
  encoding?: string;
}

// Union types for documents
export type TextBasedDocument = PDFReport | CSVFile | TXTFile;
export type HealthDocument = VCFFile | TextBasedDocument;

export interface VCFUploadRequest {
  file: File;
  metadata?: {
    description?: string;
    sampleId?: string;
  };
}

export interface TextDocumentUploadRequest {
  file: File;
  documentType:
    | "lab_report"
    | "imaging"
    | "clinical_notes"
    | "genetic_test"
    | "pathology"
    | "dataset"
    | "notes"
    | "other";
  metadata?: {
    description?: string;
    reportDate?: string;
    provider?: string;
  };
}

// Legacy type alias for compatibility
export type PDFUploadRequest = TextDocumentUploadRequest;

export type HealthDocumentUploadRequest =
  | VCFUploadRequest
  | TextDocumentUploadRequest;

export interface VCFUploadResponse {
  id: string;
  status: string;
  message?: string;
}

export interface TextDocumentUploadResponse {
  id: string;
  status: string;
  message?: string;
  pageCount?: number; // For PDFs
  rowCount?: number; // For CSVs
  lineCount?: number; // For TXTs
  isTextBased?: boolean;
}

// Legacy type alias for compatibility
export type PDFUploadResponse = TextDocumentUploadResponse;

export type HealthDocumentUploadResponse =
  | VCFUploadResponse
  | TextDocumentUploadResponse;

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
  activeFiles: string[]; // Health document IDs that are available in this chat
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
  uploadedDocuments: HealthDocument[];
  chatSessions: ChatSession[];
  activeSession?: ChatSession;
  isUploading: boolean;
  uploadProgress: UploadProgress[];
}

// Text processing results from client-side extraction
export interface PDFProcessingResult {
  text: string;
  pageCount: number;
  isTextBased: boolean;
  requiresOCR: boolean;
  extractionQuality: "high" | "medium" | "low" | "failed";
}

export interface CSVProcessingResult {
  text: string;
  rowCount: number;
  columnCount: number;
  headers: string[];
  delimiter: string;
  extractionQuality: "high" | "medium" | "low" | "failed";
}

export interface TXTProcessingResult {
  text: string;
  lineCount: number;
  encoding: string;
  extractionQuality: "high" | "medium" | "low" | "failed";
}

export type TextProcessingResult =
  | PDFProcessingResult
  | CSVProcessingResult
  | TXTProcessingResult;

export interface DocumentTypeInfo {
  label: string;
  description: string;
  icon: string;
  color: string;
  fileTypes?: string[]; // Which file types this document type applies to
}
