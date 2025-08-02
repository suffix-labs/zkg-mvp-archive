import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../hooks/useAuth";
import { AppLayout } from "../components/AppLayout";
import { QueryDetailsModal } from "../components/query/QueryDetailsModal";
import {
  genomicService,
  type GenomicQuery,
  getQueryDisplayName,
} from "../services/genomic";

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [selectedQueryId, setSelectedQueryId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Fetch user's genomic queries
  const { data: queries = [], isLoading: isLoadingQueries } = useQuery({
    queryKey: ["genomic-queries"],
    queryFn: () => genomicService.getQueries(),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });

  // Fetch user's uploaded proofs
  const { data: proofs = [], isLoading: isLoadingProofs } = useQuery({
    queryKey: ["user-proofs"],
    queryFn: () => genomicService.getProofs(),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });

  // Fetch selected query details
  const { data: selectedQuery, isLoading: isLoadingQueryDetails } = useQuery({
    queryKey: ["query-details", selectedQueryId],
    queryFn: () =>
      selectedQueryId ? genomicService.getQueryDetails(selectedQueryId) : null,
    enabled: !!selectedQueryId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });

  // Calculate stats from real data
  const safeQueries = Array.isArray(queries) ? queries : [];
  const queryStats = {
    totalQueries: safeQueries.length,
    completedQueries: safeQueries.filter((q) => q.Status === "completed")
      .length,
    processingQueries: safeQueries.filter((q) => q.Status === "processing")
      .length,
    failedQueries: safeQueries.filter((q) => q.Status === "failed").length,
  };

  const proofStats = {
    totalProofs: Array.isArray(proofs) ? proofs.length : 0,
    uploadedProofs: Array.isArray(proofs) ? proofs.length : 0, // All fetched proofs are considered uploaded
    processingProofs: 0, // No processing status in current API response
  };

  const getUserInitials = (name: string): string => {
    return name
      .split(" ")
      .map((part) => part.charAt(0))
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString();
  };

  const getStatusBadge = (status: string) => {
    const statusStyles = {
      complete: "bg-green-100 text-green-800",
      completed: "bg-green-100 text-green-800",
      processing: "bg-yellow-100 text-yellow-800",
      failed: "bg-red-100 text-red-800",
      requested: "bg-blue-100 text-blue-800",
      uploaded: "bg-green-100 text-green-800",
      generating: "bg-blue-100 text-blue-800",
    };

    return (
      <span
        className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${statusStyles[status as keyof typeof statusStyles] || "bg-gray-100 text-gray-800"}`}
      >
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  const handleViewDetails = (queryId: string) => {
    setSelectedQueryId(queryId);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedQueryId(null);
  };

  const getQuerySummary = (query: GenomicQuery): string => {
    if (query.Status === "completed" && query.ProofResults?.summary) {
      return query.ProofResults.summary;
    } else if (query.Status === "failed" && query.ErrorMessage) {
      return query.ErrorMessage;
    } else if (query.Status === "processing") {
      return "Generating zero-knowledge proof...";
    } else if (query.QueryDetails) {
      if (
        query.QueryDetails.query_mode === "trait" &&
        query.QueryDetails.trait
      ) {
        return `${query.QueryDetails.trait.replace("-", " ")} analysis`;
      } else if (
        query.QueryDetails.query_mode === "dynamic" &&
        query.QueryDetails.position
      ) {
        return `Position ${query.QueryDetails.position} analysis`;
      }
    }
    return "Genomic query analysis";
  };

  return (
    <AppLayout>
      <div className="p-8 bg-gray-50 min-h-full">
        {/* User Welcome Section */}
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">
              Main Dashboard{user?.name ? ` - ${user.name}` : ""}
            </h1>
            <p className="text-gray-600">
              Securely analyze and provide genomic data with zero-knowledge
              proofs
            </p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-md flex items-center space-x-4">
            <div className="bg-blue-600 rounded-full h-12 w-12 flex items-center justify-center text-white font-bold">
              {user?.name ? getUserInitials(user.name) : "?"}
            </div>
            <div>
              <p className="text-sm text-gray-500">Logged in as</p>
              <p className="text-sm text-gray-600 mt-1">{user?.email}</p>
            </div>
          </div>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-blue-500">
            <h3 className="text-gray-500 text-sm uppercase font-semibold">
              Total Queries
            </h3>
            {isLoadingQueries ? (
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-24"></div>
              </div>
            ) : (
              <>
                <p className="text-3xl font-bold">{queryStats.totalQueries}</p>
                <p className="text-gray-600 text-sm mt-2">
                  {queryStats.processingQueries > 0 &&
                    `${queryStats.processingQueries} processing`}
                </p>
              </>
            )}
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-green-500">
            <h3 className="text-gray-500 text-sm uppercase font-semibold">
              Completed Queries
            </h3>
            {isLoadingQueries ? (
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-24"></div>
              </div>
            ) : (
              <>
                <p className="text-3xl font-bold">
                  {queryStats.completedQueries}
                </p>
                <p className="text-gray-600 text-sm mt-2">
                  {queryStats.totalQueries > 0
                    ? `${Math.round((queryStats.completedQueries / queryStats.totalQueries) * 100)}% completion rate`
                    : "No queries yet"}
                </p>
              </>
            )}
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-purple-500">
            <h3 className="text-gray-500 text-sm uppercase font-semibold">
              Provided Proofs
            </h3>
            {isLoadingProofs ? (
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-24"></div>
              </div>
            ) : (
              <>
                <p className="text-3xl font-bold">{proofStats.totalProofs}</p>
                <p className="text-gray-600 text-sm mt-2">
                  {proofStats.uploadedProofs} proofs available
                </p>
              </>
            )}
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-yellow-500">
            <h3 className="text-gray-500 text-sm uppercase font-semibold">
              Processing
            </h3>
            <p className="text-3xl font-bold">
              {isLoadingQueries || isLoadingProofs
                ? "..."
                : queryStats.processingQueries + proofStats.processingProofs}
            </p>
            <p className="text-gray-600 text-sm mt-2">Active operations</p>
          </div>
        </div>

        {/* Quick Overview Sections */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Recent Queries Preview */}
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="px-6 py-4 bg-blue-600 text-white">
              <h2 className="text-xl font-semibold">Recent Queries</h2>
            </div>

            {isLoadingQueries ? (
              <div className="p-4">
                <div className="animate-pulse space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="flex space-x-4">
                      <div className="h-3 bg-gray-200 rounded w-24"></div>
                      <div className="h-3 bg-gray-200 rounded w-32"></div>
                      <div className="h-3 bg-gray-200 rounded w-20"></div>
                    </div>
                  ))}
                </div>
              </div>
            ) : safeQueries.length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-gray-500 mb-3">No queries yet</p>
                <Link
                  to="/query"
                  className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
                >
                  Create First Query
                </Link>
              </div>
            ) : (
              <div className="p-4">
                <div className="space-y-4">
                  {safeQueries.slice(0, 3).map((query) => (
                    <div
                      key={query.ID}
                      className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex-1">
                          <h4 className="text-sm font-medium text-gray-900 mb-1">
                            {getQueryDisplayName(query)}
                          </h4>
                          <p className="text-xs text-gray-500 mb-2">
                            {query.Provider} • {formatDate(query.CreatedAt)}
                          </p>
                          <p className="text-xs text-gray-600 line-clamp-2">
                            {getQuerySummary(query)}
                          </p>
                        </div>
                        <div className="flex flex-col items-end space-y-2">
                          {getStatusBadge(query.Status)}
                          <button
                            onClick={() => handleViewDetails(query.ID)}
                            className="text-xs text-blue-600 hover:text-blue-800 hover:underline"
                          >
                            View Details
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {safeQueries.length > 3 && (
                  <div className="mt-3 text-center">
                    <Link
                      to="/queries"
                      className="text-blue-600 hover:underline text-sm"
                    >
                      View all {safeQueries.length} queries
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Provided Proofs Preview */}
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="px-6 py-4 bg-purple-600 text-white">
              <h2 className="text-xl font-semibold">Provided Proofs</h2>
            </div>

            {isLoadingProofs ? (
              <div className="p-4">
                <div className="animate-pulse space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="flex space-x-4">
                      <div className="h-3 bg-gray-200 rounded w-24"></div>
                      <div className="h-3 bg-gray-200 rounded w-32"></div>
                      <div className="h-3 bg-gray-200 rounded w-20"></div>
                    </div>
                  ))}
                </div>
              </div>
            ) : !Array.isArray(proofs) || proofs.length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-gray-500 mb-3">No proofs provided yet</p>
                <Link
                  to="/become-provider"
                  className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-purple-600 hover:bg-purple-700"
                >
                  Start Providing Proofs
                </Link>
              </div>
            ) : (
              <div className="p-4">
                <div className="space-y-3">
                  {proofs.slice(0, 3).map((proof) => (
                    <div
                      key={proof.ID}
                      className="flex justify-between items-center py-2 border-b border-gray-100 last:border-b-0"
                    >
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {proof.ProofType
                            ? proof.ProofType.replace("_", " ").toUpperCase()
                            : "Provided Proof"}
                        </p>
                        <p className="text-xs text-gray-500">
                          {proof.QueryID
                            ? `Query: #${proof.QueryID.slice(0, 8)}...`
                            : `ID: ${proof.ID.slice(0, 8)}...`}
                        </p>
                      </div>
                      <div className="text-right">
                        {getStatusBadge("uploaded")}
                        <p className="text-xs text-gray-500 mt-1">
                          {formatDate(proof.CreatedAt)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                {proofs.length > 3 && (
                  <div className="mt-3 text-center">
                    <Link
                      to="/become-provider"
                      className="text-purple-600 hover:underline text-sm"
                    >
                      View all {proofs.length} proofs
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link
            to="/query"
            className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow border-2 border-transparent hover:border-blue-500"
          >
            <div className="text-blue-600 mb-3">
              <svg
                className="w-8 h-8"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
              </svg>
            </div>
            <h3 className="font-semibold text-gray-800">Query Data</h3>
            <p className="text-sm text-gray-600">
              Search genomic datasets with zero-knowledge proofs
            </p>
          </Link>

          <Link
            to="/become-provider"
            className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow border-2 border-transparent hover:border-purple-500"
          >
            <div className="text-purple-600 mb-3">
              <svg
                className="w-8 h-8"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                />
              </svg>
            </div>
            <h3 className="font-semibold text-gray-800">Provide Data</h3>
            <p className="text-sm text-gray-600">
              Provide genomic proofs and earn from queries
            </p>
          </Link>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="text-gray-600 mb-3">
              <svg
                className="w-8 h-8"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <h3 className="font-semibold text-gray-800">Help & Support</h3>
            <p className="text-sm text-gray-600">
              Documentation and support resources
            </p>
          </div>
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
                About ZKGenomics Platform
              </h3>
              <div className="mt-2 text-sm text-blue-700">
                <p>
                  ZKGenomics enables secure genomic data sharing through
                  zero-knowledge proofs:
                </p>
                <ul className="mt-2 ml-4 list-disc space-y-1">
                  <li>
                    <strong>Query data</strong> without accessing raw genomic
                    information
                  </li>
                  <li>
                    <strong>Provide data</strong> while maintaining complete
                    privacy
                  </li>
                  <li>
                    <strong>Earn rewards</strong> from proofs you provide
                  </li>
                  <li>
                    <strong>Full compliance</strong> with privacy regulations
                    worldwide
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Query Details Modal */}
        {selectedQuery && !isLoadingQueryDetails && (
          <QueryDetailsModal
            query={selectedQuery}
            isOpen={isModalOpen}
            onClose={handleCloseModal}
          />
        )}
      </div>
    </AppLayout>
  );
};
