import { protectedApiRequest } from "../utils/api";
import { authService } from "./auth";

// Interface definitions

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

// Helper functions for displaying query information
export const getQueryDisplayName = (query: GenomicQuery): string => {
  if (!query.QueryDetails) return `Query #${query.ID.slice(0, 8)}`;

  const details = query.QueryDetails;
  if (details.query_mode === "trait" && details.trait) {
    const traitNames: Record<string, string> = {
      brca1: "BRCA1 Gene",
      "eye-color": "Eye Color",
      herc2: "HERC2 Gene",
    };
    return traitNames[details.trait] || details.trait.toUpperCase();
  } else if (details.query_mode === "dynamic" && details.position) {
    return `Position ${details.position}`;
  }

  return details.query_type || "Genomic Query";
};

export const getQueryDescription = (query: GenomicQuery): string => {
  if (!query.QueryDetails) return "No details available";

  const details = query.QueryDetails;
  if (details.query_mode === "trait" && details.trait) {
    const descriptions: Record<string, string> = {
      brca1:
        "Analysis of BRCA1 gene variants associated with breast cancer risk",
      "eye-color": "Prediction of eye color based on genetic markers",
      herc2: "Analysis of HERC2 gene variants affecting pigmentation",
    };
    return descriptions[details.trait] || `Analysis of ${details.trait} trait`;
  } else if (details.query_mode === "dynamic") {
    return `Dynamic analysis at genomic position ${details.position} (${details.ref}>${details.alt})`;
  }

  return "Genomic data analysis";
};

export const getProofResultsSummary = (results: ProofResults): string => {
  if (results.summary) return results.summary;

  if (results.results) {
    const res = results.results;
    if (typeof res.trait === "string" && typeof res.confidence === "string") {
      return `${res.trait} analysis completed with ${res.confidence} confidence`;
    } else if (typeof res.allele_frequency === "number") {
      return `Variant frequency: ${(res.allele_frequency * 100).toFixed(1)}%`;
    }
  }

  return "Proof generation completed successfully";
};

export const formatProofResults = (
  results: ProofResults,
): Array<{ key: string; value: string; category: string }> => {
  const formatted: Array<{ key: string; value: string; category: string }> = [];

  if (!results.results) return formatted;

  const res = results.results;

  // Helper function to safely convert unknown to string
  const toString = (value: unknown): string => {
    if (typeof value === "string") return value;
    if (typeof value === "number") return value.toString();
    if (typeof value === "boolean") return value ? "Yes" : "No";
    return String(value);
  };

  // Basic information
  if (typeof res.trait === "string") {
    formatted.push({ key: "Trait", value: res.trait, category: "Basic" });
  }
  if (typeof res.gene === "string") {
    formatted.push({ key: "Gene", value: res.gene, category: "Basic" });
  }
  if (typeof res.chromosome === "string") {
    formatted.push({
      key: "Chromosome",
      value: res.chromosome,
      category: "Basic",
    });
  }
  if (
    typeof res.position === "string" ||
    typeof res.genomic_position === "string"
  ) {
    const position = res.position || res.genomic_position;
    formatted.push({
      key: "Position",
      value: toString(position),
      category: "Basic",
    });
  }

  // Genetic information
  if (typeof res.genotype === "string") {
    formatted.push({
      key: "Genotype",
      value: res.genotype,
      category: "Genetic",
    });
  }
  if (typeof res.reference_allele === "string") {
    formatted.push({
      key: "Reference Allele",
      value: res.reference_allele,
      category: "Genetic",
    });
  }
  if (typeof res.alternative_allele === "string") {
    formatted.push({
      key: "Alternative Allele",
      value: res.alternative_allele,
      category: "Genetic",
    });
  }
  if (typeof res.variant_type === "string") {
    formatted.push({
      key: "Variant Type",
      value: res.variant_type,
      category: "Genetic",
    });
  }

  // Analysis results
  if (typeof res.allele_frequency === "number") {
    formatted.push({
      key: "Allele Frequency",
      value: `${(res.allele_frequency * 100).toFixed(2)}%`,
      category: "Results",
    });
  }
  if (typeof res.population_frequency === "number") {
    formatted.push({
      key: "Population Frequency",
      value: `${(res.population_frequency * 100).toFixed(2)}%`,
      category: "Results",
    });
  }
  if (typeof res.confidence === "string") {
    formatted.push({
      key: "Confidence",
      value: res.confidence,
      category: "Results",
    });
  }
  if (typeof res.risk_level === "string") {
    formatted.push({
      key: "Risk Level",
      value: res.risk_level,
      category: "Results",
    });
  }
  if (typeof res.predicted_color === "string") {
    formatted.push({
      key: "Predicted Color",
      value: res.predicted_color,
      category: "Results",
    });
  }
  if (typeof res.phenotype_effect === "string") {
    formatted.push({
      key: "Phenotype Effect",
      value: res.phenotype_effect,
      category: "Results",
    });
  }

  // Statistical information
  if (typeof res.total_samples === "number") {
    formatted.push({
      key: "Total Samples",
      value: res.total_samples.toString(),
      category: "Statistics",
    });
  }
  if (res.genotype_count && typeof res.genotype_count === "object") {
    const counts = res.genotype_count as Record<string, unknown>;
    if (typeof counts.homozygous_ref === "number") {
      formatted.push({
        key: "Homozygous Reference",
        value: counts.homozygous_ref.toString(),
        category: "Statistics",
      });
    }
    if (typeof counts.heterozygous === "number") {
      formatted.push({
        key: "Heterozygous",
        value: counts.heterozygous.toString(),
        category: "Statistics",
      });
    }
    if (typeof counts.homozygous_alt === "number") {
      formatted.push({
        key: "Homozygous Alternative",
        value: counts.homozygous_alt.toString(),
        category: "Statistics",
      });
    }
  }

  // Technical information
  if (typeof res.variant_detected === "boolean") {
    formatted.push({
      key: "Variant Detected",
      value: res.variant_detected ? "Yes" : "No",
      category: "Technical",
    });
  }
  if (typeof res.variant_found === "boolean") {
    formatted.push({
      key: "Variant Found",
      value: res.variant_found ? "Yes" : "No",
      category: "Technical",
    });
  }
  if (typeof res.proof_verified === "boolean") {
    formatted.push({
      key: "Proof Verified",
      value: res.proof_verified ? "Yes" : "No",
      category: "Technical",
    });
  }
  if (
    typeof res.analysis_timestamp === "string" ||
    typeof res.analysis_timestamp === "number"
  ) {
    formatted.push({
      key: "Analysis Time",
      value: new Date(res.analysis_timestamp).toLocaleString(),
      category: "Technical",
    });
  }

  return formatted;
};

class GenomicService {
  // Submit query
  async submitQuery(
    request: QuerySubmissionRequest,
  ): Promise<QuerySubmissionResponse> {
    return protectedApiRequest(
      "/query/new",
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

  // Get user queries
  async getQueries(): Promise<GenomicQuery[]> {
    console.log("🔍 Fetching user queries from /query/userQueries...");
    try {
      const response: { queries: GenomicQuery[] } = await protectedApiRequest(
        "/query/userQueries",
        {
          method: "GET",
        },
        () => authService.getAuthHeaders(),
      );
      console.log("✅ Successfully fetched queries response:", response);
      console.log("📊 Response type:", typeof response);
      console.log("📈 Is array:", Array.isArray(response));

      // Extract queries array from the response object
      const queries = response.queries || [];
      console.log("📋 Extracted queries:", queries);
      console.log("🔢 Queries count:", queries.length);

      return queries;
    } catch (error) {
      console.error("❌ Error fetching queries:", error);
      throw error;
    }
  }

  // Get query details by ID
  async getQueryDetails(queryId: string): Promise<GenomicQuery> {
    console.log(
      "🔍 Fetching query details from /query/:id/details...",
      queryId,
    );
    try {
      const response: QueryDetailsResponse = await protectedApiRequest(
        `/query/${queryId}/details`,
        {
          method: "GET",
        },
        () => authService.getAuthHeaders(),
      );
      console.log("✅ Successfully fetched query details:", response);
      return response.query;
    } catch (error) {
      console.error("❌ Error fetching query details:", error);
      throw error;
    }
  }

  // Get user proofs
  async getProofs(): Promise<GenomicProof[]> {
    console.log("🔍 Fetching user proofs from /proof/proofs...");
    try {
      const response: GenomicProofsResponse = await protectedApiRequest(
        "/proof/proofs",
        {
          method: "GET",
        },
        () => authService.getAuthHeaders(),
      );
      console.log("✅ Successfully fetched proofs response:", response);
      return response.proofs || [];
    } catch (error) {
      console.error("❌ Error fetching proofs:", error);
      throw error;
    }
  }
}

export const genomicService = new GenomicService();
