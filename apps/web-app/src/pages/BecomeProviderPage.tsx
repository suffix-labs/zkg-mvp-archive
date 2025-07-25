import React from "react";
import { useQuery } from "@tanstack/react-query";
import { AppLayout } from "../components/AppLayout";
import { genomicService } from "../services/genomic";

export const BecomeProviderPage: React.FC = () => {
  // Fetch user's uploaded proofs
  const {
    data: proofs = [],
    isLoading: isLoadingProofs,
    isError: isProofsError,
    error: proofsError,
  } = useQuery({
    queryKey: ["user-proofs"],
    queryFn: () => genomicService.getProofs(),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: false, // Don't retry on failure to avoid infinite loops
    refetchOnWindowFocus: false, // Don't refetch when window regains focus
  });

  // Calculate stats from real data
  const safeProofs = Array.isArray(proofs) ? proofs : [];
  const stats = {
    totalProofs: safeProofs.length,
    uploadedProofs: safeProofs.length, // All fetched proofs are considered uploaded
    processingProofs: 0, // No processing status in GenomicProof
    failedProofs: 0, // No failed status in GenomicProof
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString();
  };

  const getStatusBadge = (status: string) => {
    const statusStyles = {
      uploaded: "bg-green-100 text-green-800",
      processing: "bg-yellow-100 text-yellow-800",
      failed: "bg-red-100 text-red-800",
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

  return (
    <AppLayout>
      <div className="p-8 bg-gray-50 min-h-full">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            Become a Proof Provider
          </h1>
          <p className="text-gray-600">
            Set up your CLI to respond to genomic queries and earn from
            responses while maintaining privacy
          </p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-purple-500">
            <h3 className="text-gray-500 text-sm uppercase font-semibold">
              Total Responses
            </h3>
            {isLoadingProofs ? (
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-24"></div>
              </div>
            ) : (
              <>
                <p className="text-3xl font-bold">{stats.totalProofs}</p>
                <p className="text-gray-600 text-sm mt-2">
                  {stats.processingProofs > 0 &&
                    `${stats.processingProofs} processing`}
                </p>
              </>
            )}
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-green-500">
            <h3 className="text-gray-500 text-sm uppercase font-semibold">
              Available Responses
            </h3>
            {isLoadingProofs ? (
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-24"></div>
              </div>
            ) : (
              <>
                <p className="text-3xl font-bold">{stats.uploadedProofs}</p>
                <p className="text-gray-600 text-sm mt-2">Ready for queries</p>
              </>
            )}
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-yellow-500">
            <h3 className="text-gray-500 text-sm uppercase font-semibold">
              Processing
            </h3>
            {isLoadingProofs ? (
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-24"></div>
              </div>
            ) : (
              <>
                <p className="text-3xl font-bold">{stats.processingProofs}</p>
                <p className="text-gray-600 text-sm mt-2">
                  {stats.processingProofs > 0
                    ? "Being processed"
                    : "None processing"}
                </p>
              </>
            )}
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-red-500">
            <h3 className="text-gray-500 text-sm uppercase font-semibold">
              Connection Issues
            </h3>
            {isLoadingProofs ? (
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-24"></div>
              </div>
            ) : (
              <>
                <p className="text-3xl font-bold">{stats.failedProofs}</p>
                <p className="text-gray-600 text-sm mt-2">
                  {stats.failedProofs > 0
                    ? "Require attention"
                    : "All connected"}
                </p>
              </>
            )}
          </div>
        </div>

        {/* Query Response Status Section */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden mb-8">
          <div className="px-6 py-4 bg-purple-600 text-white flex justify-between items-center">
            <h2 className="text-xl font-semibold">Query Response Status</h2>
            <button className="bg-white text-purple-600 px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-100 transition-colors">
              Refresh Status
            </button>
          </div>

          {isLoadingProofs ? (
            <div className="p-6">
              <div className="animate-pulse space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="flex space-x-4">
                    <div className="h-4 bg-gray-200 rounded w-32"></div>
                    <div className="h-4 bg-gray-200 rounded w-40"></div>
                    <div className="h-4 bg-gray-200 rounded w-24"></div>
                    <div className="h-4 bg-gray-200 rounded w-48"></div>
                    <div className="h-4 bg-gray-200 rounded w-20"></div>
                  </div>
                ))}
              </div>
            </div>
          ) : isProofsError ? (
            <div className="p-6">
              <div className="bg-red-50 border border-red-200 rounded-md p-4">
                <div className="text-red-700">
                  Error loading proofs:{" "}
                  {proofsError instanceof Error
                    ? proofsError.message
                    : "Unknown error"}
                </div>
              </div>
            </div>
          ) : safeProofs.length === 0 ? (
            <div className="p-6 text-center">
              <div className="text-gray-500 mb-4">
                <svg
                  className="mx-auto h-12 w-12"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 48 48"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                  />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No query responses yet
              </h3>
              <p className="text-gray-500 mb-4">
                Use the ZKGenomics CLI to start responding to queries
              </p>
              <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mt-4">
                <p className="text-yellow-800 text-sm">
                  <strong>Get Started:</strong> Reach out for CLI access to
                  start responding to queries.
                </p>
                <a
                  href="mailto:thomas@zkgenomics.xyz"
                  className="text-blue-500 hover:underline"
                >
                  Contact Us
                </a>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Response ID
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Response Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Response Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Queries Served
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Earnings
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {safeProofs.map((proof) => (
                    <tr key={proof.ID} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-purple-600">
                        #{proof.ID.slice(0, 8)}...
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                        Query Response
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                        {formatDate(proof.CreatedAt)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge("uploaded")}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                        0
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                        <span className="text-green-600 font-medium">
                          $0.00
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                        <button className="text-purple-600 hover:underline mr-3">
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Benefits Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              Why Respond to Queries?
            </h3>
            <ul className="space-y-3">
              <li className="flex items-start">
                <svg
                  className="h-5 w-5 text-green-500 mt-0.5 mr-3"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
                <div>
                  <p className="font-medium text-gray-900">Earn Revenue</p>
                  <p className="text-sm text-gray-600">
                    Get paid for every query response you provide
                  </p>
                </div>
              </li>
              <li className="flex items-start">
                <svg
                  className="h-5 w-5 text-green-500 mt-0.5 mr-3"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
                <div>
                  <p className="font-medium text-gray-900">Maintain Privacy</p>
                  <p className="text-sm text-gray-600">
                    Your raw data never leaves your control
                  </p>
                </div>
              </li>
              <li className="flex items-start">
                <svg
                  className="h-5 w-5 text-green-500 mt-0.5 mr-3"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
                <div>
                  <p className="font-medium text-gray-900">Advance Research</p>
                  <p className="text-sm text-gray-600">
                    Support genomic research by responding to queries while
                    staying anonymous
                  </p>
                </div>
              </li>
            </ul>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              Supported Data Types
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-gray-50 p-3 rounded">
                <p className="font-medium text-sm">VCF Files</p>
                <p className="text-xs text-gray-600">Variant Call Format</p>
              </div>
              <div className="bg-gray-50 p-3 rounded opacity-60">
                <p className="font-medium text-sm">FASTQ</p>
                <p className="text-xs text-gray-600">Coming Soon</p>
              </div>
              <div className="bg-gray-50 p-3 rounded opacity-60">
                <p className="font-medium text-sm">BAM/SAM</p>
                <p className="text-xs text-gray-600">Coming Soon</p>
              </div>
              <div className="bg-gray-50 p-3 rounded opacity-60">
                <p className="font-medium text-sm">PLINK</p>
                <p className="text-xs text-gray-600">Coming Soon</p>
              </div>
            </div>
          </div>
        </div>

        {/* Help Section */}
        <div className="bg-blue-50 border border-blue-200 rounded-md p-6">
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
                About Query Responding
              </h3>
              <div className="mt-2 text-sm text-blue-700">
                <p>
                  As a query responder, you run a service that responds to
                  genomic queries while maintaining privacy through
                  zero-knowledge proofs:
                </p>
                <ul className="mt-2 ml-4 list-disc space-y-1">
                  <li>
                    Your raw genomic data never leaves your local environment
                  </li>
                  <li>
                    Your CLI automatically responds to queries with
                    cryptographic proofs
                  </li>
                  <li>
                    Data consumers get query results without accessing your data
                    directly
                  </li>
                  <li>
                    You maintain full control over your data and its usage
                  </li>
                  <li>
                    Automatic revenue sharing based on query responses provided
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};
