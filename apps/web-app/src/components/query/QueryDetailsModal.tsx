import React from "react";
import {
  X,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  FileText,
  BarChart3,
  Dna,
} from "lucide-react";
import {
  type GenomicQuery,
  getQueryDisplayName,
  getQueryDescription,
  getProofResultsSummary,
  formatProofResults,
} from "../../services/genomic";

interface QueryDetailsModalProps {
  query: GenomicQuery;
  isOpen: boolean;
  onClose: () => void;
}

export const QueryDetailsModal: React.FC<QueryDetailsModalProps> = ({
  query,
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case "completed":
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case "processing":
        return <Clock className="w-5 h-5 text-yellow-500" />;
      case "failed":
        return <XCircle className="w-5 h-5 text-red-500" />;
      case "requested":
        return <AlertCircle className="w-5 h-5 text-blue-500" />;
      default:
        return <AlertCircle className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "completed":
        return "bg-green-100 text-green-800";
      case "processing":
        return "bg-yellow-100 text-yellow-800";
      case "failed":
        return "bg-red-100 text-red-800";
      case "requested":
        return "bg-blue-100 text-blue-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formattedResults = query.ProofResults
    ? formatProofResults(query.ProofResults)
    : [];
  const resultsByCategory = formattedResults.reduce(
    (acc, item) => {
      if (!acc[item.category]) acc[item.category] = [];
      acc[item.category].push(item);
      return acc;
    },
    {} as Record<string, typeof formattedResults>,
  );

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold">
                {getQueryDisplayName(query)}
              </h2>
              <p className="text-blue-100 text-sm mt-1">
                {getQueryDescription(query)}
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white hover:bg-opacity-20 rounded-lg transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          {/* Status and Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-2">
                {getStatusIcon(query.Status)}
                <span
                  className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(query.Status)}`}
                >
                  {query.Status.charAt(0).toUpperCase() + query.Status.slice(1)}
                </span>
              </div>
              <p className="text-sm text-gray-600">Query Status</p>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-2">
                <Clock className="w-5 h-5 text-gray-500" />
                <span className="text-sm font-medium">
                  {formatDate(query.CreatedAt)}
                </span>
              </div>
              <p className="text-sm text-gray-600">Created</p>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-2">
                <FileText className="w-5 h-5 text-gray-500" />
                <span className="text-sm font-medium">
                  #{query.ID.slice(0, 8)}...
                </span>
              </div>
              <p className="text-sm text-gray-600">Query ID</p>
            </div>
          </div>

          {/* Query Details */}
          {query.QueryDetails && (
            <div className="mb-8">
              <div className="flex items-center space-x-2 mb-4">
                <Dna className="w-5 h-5 text-blue-600" />
                <h3 className="text-lg font-semibold text-gray-800">
                  Query Parameters
                </h3>
              </div>

              <div className="bg-blue-50 rounded-lg p-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700">
                      Dataset Provider
                    </label>
                    <p className="text-sm text-gray-900 mt-1">
                      {query.QueryDetails.dataset}
                    </p>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-700">
                      Query Type
                    </label>
                    <p className="text-sm text-gray-900 mt-1">
                      {query.QueryDetails.query_type}
                    </p>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-700">
                      Analysis Mode
                    </label>
                    <p className="text-sm text-gray-900 mt-1 capitalize">
                      {query.QueryDetails.query_mode}
                    </p>
                  </div>

                  {query.QueryDetails.query_mode === "trait" &&
                    query.QueryDetails.trait && (
                      <div>
                        <label className="text-sm font-medium text-gray-700">
                          Target Trait
                        </label>
                        <p className="text-sm text-gray-900 mt-1 capitalize">
                          {query.QueryDetails.trait.replace("-", " ")}
                        </p>
                      </div>
                    )}

                  {query.QueryDetails.query_mode === "dynamic" && (
                    <>
                      <div>
                        <label className="text-sm font-medium text-gray-700">
                          Genomic Position
                        </label>
                        <p className="text-sm text-gray-900 mt-1">
                          {query.QueryDetails.position}
                        </p>
                      </div>

                      <div>
                        <label className="text-sm font-medium text-gray-700">
                          Reference Allele
                        </label>
                        <p className="text-sm text-gray-900 mt-1 font-mono">
                          {query.QueryDetails.ref}
                        </p>
                      </div>

                      <div>
                        <label className="text-sm font-medium text-gray-700">
                          Alternative Allele
                        </label>
                        <p className="text-sm text-gray-900 mt-1 font-mono">
                          {query.QueryDetails.alt}
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Proof Results */}
          {query.Status === "completed" && query.ProofResults && (
            <div className="mb-8">
              <div className="flex items-center space-x-2 mb-4">
                <BarChart3 className="w-5 h-5 text-green-600" />
                <h3 className="text-lg font-semibold text-gray-800">
                  Analysis Results
                </h3>
              </div>

              {/* Summary */}
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                <h4 className="font-medium text-green-800 mb-2">Summary</h4>
                <p className="text-green-700">
                  {getProofResultsSummary(query.ProofResults)}
                </p>
              </div>

              {/* Detailed Results */}
              {Object.keys(resultsByCategory).length > 0 && (
                <div className="space-y-6">
                  {Object.entries(resultsByCategory).map(
                    ([category, items]) => (
                      <div
                        key={category}
                        className="bg-white border border-gray-200 rounded-lg p-4"
                      >
                        <h4 className="font-medium text-gray-800 mb-3 pb-2 border-b border-gray-200">
                          {category} Information
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {items.map((item, index) => (
                            <div
                              key={index}
                              className="flex justify-between items-center py-2"
                            >
                              <span className="text-sm font-medium text-gray-600">
                                {item.key}
                              </span>
                              <span className="text-sm text-gray-900 font-mono">
                                {item.value}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ),
                  )}
                </div>
              )}

              {/* Proof Metadata */}
              {query.ProofResults.proof_id && (
                <div className="bg-gray-50 rounded-lg p-4 mt-6">
                  <h4 className="font-medium text-gray-800 mb-2">
                    Proof Information
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium text-gray-600">
                        Proof ID:
                      </span>
                      <span className="ml-2 font-mono text-gray-900">
                        #{query.ProofResults.proof_id.slice(0, 16)}...
                      </span>
                    </div>
                    {query.ProofResults.generated_at && (
                      <div>
                        <span className="font-medium text-gray-600">
                          Generated:
                        </span>
                        <span className="ml-2 text-gray-900">
                          {formatDate(query.ProofResults.generated_at)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Error Information */}
          {query.Status === "failed" && query.ErrorMessage && (
            <div className="mb-8">
              <div className="flex items-center space-x-2 mb-4">
                <XCircle className="w-5 h-5 text-red-600" />
                <h3 className="text-lg font-semibold text-gray-800">
                  Error Details
                </h3>
              </div>

              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-red-700">{query.ErrorMessage}</p>
                <div className="mt-3 text-sm text-red-600">
                  <p>
                    If this error persists, please contact support with the
                    query ID above.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Processing Status */}
          {query.Status === "processing" && (
            <div className="mb-8">
              <div className="flex items-center space-x-2 mb-4">
                <Clock className="w-5 h-5 text-yellow-600" />
                <h3 className="text-lg font-semibold text-gray-800">
                  Processing Status
                </h3>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <p className="text-yellow-700">
                  Your query is currently being processed. This may take a few
                  minutes.
                </p>
                <div className="mt-3">
                  <div className="flex items-center space-x-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-yellow-600"></div>
                    <span className="text-sm text-yellow-600">
                      Generating zero-knowledge proof...
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Timestamps */}
          <div className="border-t border-gray-200 pt-6">
            <h4 className="font-medium text-gray-800 mb-3">Timeline</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Query Created:</span>
                <span className="text-gray-900">
                  {formatDate(query.CreatedAt)}
                </span>
              </div>
              {query.UpdatedAt && query.UpdatedAt !== query.CreatedAt && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Last Updated:</span>
                  <span className="text-gray-900">
                    {formatDate(query.UpdatedAt)}
                  </span>
                </div>
              )}
              {query.CompletedAt && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Completed:</span>
                  <span className="text-gray-900">
                    {formatDate(query.CompletedAt)}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
          <div className="flex justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
