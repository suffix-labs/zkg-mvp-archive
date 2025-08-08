export interface QuerySubmissionRequest {
  dataset: string;
  query_type: string;
  query_mode: "trait" | "dynamic";
  snp_region: string;
  // For trait queries
  trait?: string;
  // For dynamic queries
  position?: string;
  ref?: string;
  alt?: string;
  parameters?: Record<string, unknown>;
}

export interface QuerySubmissionResponse {
  id: string;
  status: string;
}

export interface QueryDetails {
  dataset: string;
  query_type: string;
  query_mode: "trait" | "dynamic";
  snp_region: string;
  trait?: string;
  position?: string;
  ref?: string;
  alt?: string;
  parameters?: Record<string, unknown>;
}

export interface ProofResults {
  proof_id?: string;
  proof_type?: string;
  query_mode: "trait" | "dynamic";
  results?: Record<string, unknown>;
  summary?: string;
  generated_at?: string;
}

export interface GenomicQuery {
  ID: string;
  Provider: string;
  Type: string;
  Status: "completed" | "processing" | "failed" | "requested";
  QueryDetails?: QueryDetails;
  ProofResults?: ProofResults;
  ErrorMessage?: string;
  CompletedAt?: string;
  CreatedAt: string;
  UpdatedAt?: string;
  UserID?: string;
}

export interface GenomicProof {
  ID: string;
  UserID: string;
  QueryID?: string;
  ProofType: string;
  Proof: string;
  VerifyingKey: string;
  PublicWitness: string;
  CreatedAt: string;
  UpdatedAt: string;
}

export interface GenomicProofsResponse {
  count: number;
  proofs: GenomicProof[];
  status: string;
}

export interface QueryDetailsResponse {
  query: GenomicQuery;
  status: string;
}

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

export interface QueryFormData {
  dataset: string;
  query_type: string;
  query_mode: "trait" | "dynamic";
  trait?: string;
  position?: string;
  ref?: string;
  alt?: string;
  snp_region: string;
  parameters?: Record<string, unknown>;
}
