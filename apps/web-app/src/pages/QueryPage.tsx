import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "../components/AppLayout";
import { genomicService } from "../services/genomic";

interface QueryFormData {
  dataset: string;
  query_type: string;
  query_mode: "trait" | "dynamic";
  // For trait queries
  trait?: string;
  // For dynamic queries
  position?: string;
  ref?: string;
  alt?: string;
  // Legacy field
  snp_region: string;
  parameters?: Record<string, unknown>;
}

export const QueryPage: React.FC = () => {
  const [formData, setFormData] = useState<QueryFormData>({
    dataset: "",
    query_type: "Allele Frequency",
    query_mode: "trait", // Default to trait query
    snp_region: "demo-region",
    parameters: {},
  });

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Submit query mutation
  const submitQueryMutation = useMutation({
    mutationFn: (queryData: QueryFormData) =>
      genomicService.submitQuery(queryData),
    onSuccess: () => {
      // Invalidate queries to refresh the dashboard
      queryClient.invalidateQueries({ queryKey: ["genomic-queries"] });
      // Navigate back to dashboard
      navigate("/dashboard");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.dataset) {
      return;
    }

    // Validate based on query mode
    if (formData.query_mode === "trait" && !formData.trait) {
      return;
    }

    if (formData.query_mode === "dynamic") {
      if (!formData.position || !formData.ref || !formData.alt) {
        return;
      }
    }

    // Prepare submission data based on query mode
    const submissionData = {
      ...formData,
      snp_region:
        formData.query_mode === "dynamic"
          ? `${formData.position}:${formData.ref}>${formData.alt}`
          : formData.trait || "demo-region",
    };

    submitQueryMutation.mutate(submissionData);
  };

  const handleInputChange = (field: keyof QueryFormData, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    // Reset mutation state when form changes
    if (submitQueryMutation.isError) {
      submitQueryMutation.reset();
    }
  };

  const responders = ["Demo Responder"];

  return (
    <AppLayout>
      <div className="p-8 bg-gray-50 min-h-full">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-800 mb-2">
              New Genomic Query
            </h1>
            <p className="text-gray-600">
              Create a new query to analyze genomic data with zero-knowledge
              proofs
            </p>
          </div>

          {/* Query Form */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Provider Selection */}
              <div>
                <label
                  htmlFor="dataset"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Proof Provider
                </label>
                <select
                  id="dataset"
                  value={formData.dataset}
                  onChange={(e) => handleInputChange("dataset", e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                  disabled={submitQueryMutation.isPending}
                >
                  <option value="">Select a responder...</option>
                  {responders.map((responder) => (
                    <option key={responder} value={responder}>
                      {responder}
                    </option>
                  ))}
                </select>
              </div>

              {/* Query Mode Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Query Type
                </label>
                <div className="flex space-x-4">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="query_mode"
                      value="trait"
                      checked={formData.query_mode === "trait"}
                      onChange={(e) =>
                        handleInputChange("query_mode", e.target.value)
                      }
                      className="mr-2"
                      disabled={submitQueryMutation.isPending}
                    />
                    <span className="text-sm text-gray-700">
                      Specific Trait
                    </span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="query_mode"
                      value="dynamic"
                      checked={formData.query_mode === "dynamic"}
                      onChange={(e) =>
                        handleInputChange("query_mode", e.target.value)
                      }
                      className="mr-2"
                      disabled={submitQueryMutation.isPending}
                    />
                    <span className="text-sm text-gray-700">Dynamic Query</span>
                  </label>
                </div>
              </div>

              {/* Specific Trait Query */}
              {formData.query_mode === "trait" && (
                <div>
                  <label
                    htmlFor="trait"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Select Trait
                  </label>
                  <select
                    id="trait"
                    value={formData.trait || ""}
                    onChange={(e) => handleInputChange("trait", e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                    disabled={submitQueryMutation.isPending}
                  >
                    <option value="">Select a trait...</option>
                    <option value="brca1">BRCA1</option>
                    <option value="eye-color">Eye Color</option>
                    <option value="herc2">HERC2</option>
                  </select>
                </div>
              )}

              {/* Dynamic Query */}
              {formData.query_mode === "dynamic" && (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="position"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      Genomic Position
                    </label>
                    <input
                      type="text"
                      id="position"
                      value={formData.position || ""}
                      onChange={(e) =>
                        handleInputChange("position", e.target.value)
                      }
                      placeholder="e.g., Chr19:45411941"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                      disabled={submitQueryMutation.isPending}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="ref"
                        className="block text-sm font-medium text-gray-700 mb-2"
                      >
                        Reference Allele
                      </label>
                      <input
                        type="text"
                        id="ref"
                        value={formData.ref || ""}
                        onChange={(e) =>
                          handleInputChange("ref", e.target.value)
                        }
                        placeholder="e.g., T"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                        disabled={submitQueryMutation.isPending}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="alt"
                        className="block text-sm font-medium text-gray-700 mb-2"
                      >
                        Alternative Allele
                      </label>
                      <input
                        type="text"
                        id="alt"
                        value={formData.alt || ""}
                        onChange={(e) =>
                          handleInputChange("alt", e.target.value)
                        }
                        placeholder="e.g., C"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                        disabled={submitQueryMutation.isPending}
                      />
                    </div>
                  </div>
                  <p className="text-sm text-gray-600">
                    Specify the exact genomic position and alleles you want to
                    query for.
                  </p>
                </div>
              )}

              {/* Advanced Parameters (Optional) */}
              {formData.query_mode === "dynamic" && (
                <div className="opacity-60">
                  <label className="block text-sm font-medium text-gray-400 mb-2">
                    Advanced Parameters (Coming Soon)
                  </label>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center bg-gray-50">
                    <svg
                      className="mx-auto h-8 w-8 text-gray-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4"
                      />
                    </svg>
                    <p className="mt-2 text-sm text-gray-400">
                      Advanced parameter configuration will be available soon
                    </p>
                  </div>
                </div>
              )}

              {/* Error Message */}
              {submitQueryMutation.isError && (
                <div className="bg-red-50 border border-red-200 rounded-md p-4">
                  <div className="text-red-700">
                    {submitQueryMutation.error instanceof Error
                      ? submitQueryMutation.error.message
                      : "Failed to submit query. Please try again."}
                  </div>
                </div>
              )}

              {/* Success Message */}
              {submitQueryMutation.isSuccess && (
                <div className="bg-green-50 border border-green-200 rounded-md p-4">
                  <div className="text-green-700">
                    Query submitted successfully! Redirecting to dashboard...
                  </div>
                </div>
              )}

              {/* Form Actions */}
              <div className="flex justify-between pt-6 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => navigate("/dashboard")}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
                  disabled={submitQueryMutation.isPending}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    submitQueryMutation.isPending ||
                    !formData.dataset ||
                    (formData.query_mode === "trait" && !formData.trait) ||
                    (formData.query_mode === "dynamic" &&
                      (!formData.position || !formData.ref || !formData.alt))
                  }
                  className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                >
                  {submitQueryMutation.isPending ? (
                    <span className="flex items-center">
                      <svg
                        className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      Submitting...
                    </span>
                  ) : (
                    "Submit Query"
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Info Panel */}
          <div className="mt-8 bg-blue-50 border border-blue-200 rounded-md p-6">
            <div className="flex">
              <svg
                className="h-5 w-5 text-blue-400"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                  clipRule="evenodd"
                />
              </svg>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-blue-800">
                  About Zero-Knowledge Queries
                </h3>
                <div className="mt-2 text-sm text-blue-700">
                  <p>
                    Your genomic queries are processed using zero-knowledge
                    proofs, ensuring that:
                  </p>
                  <ul className="mt-2 ml-4 list-disc space-y-1">
                    <li>Your query parameters remain private</li>
                    <li>Only statistical results are returned, not raw data</li>
                    <li>
                      Data providers can verify computation without accessing
                      your query
                    </li>
                    <li>Full compliance with privacy regulations</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};
