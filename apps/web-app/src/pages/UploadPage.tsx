import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { AppLayout } from "../components/AppLayout";
import { FileUpload } from "../components/FileUpload";
import { healthDataService } from "../services/health";
import { DOCUMENT_TYPES } from "../utils/textProcessing";
import type { HealthDocument, TextBasedDocument, PDFReport, CSVFile, TXTFile } from "../types/health";

export const UploadPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);

  // Fetch uploaded files
  const { data: uploadedFiles = [], isLoading, refetch } = useQuery({
    queryKey: ["uploaded-files"],
    queryFn: () => healthDataService.getUploadedFiles(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Delete file mutation
  const deleteFileMutation = useMutation({
    mutationFn: (fileId: string) => healthDataService.deleteFile(fileId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["uploaded-files"] });
    },
  });

  const handleUploadSuccess = (file: HealthDocument) => {
    setUploadError(null);
    setUploadSuccess(`Successfully uploaded ${file.name}`);
    refetch();
    
    // Clear success message after 3 seconds
    setTimeout(() => setUploadSuccess(null), 3000);
  };

  const handleUploadError = (error: string) => {
    setUploadSuccess(null);
    setUploadError(error);
    
    // Clear error message after 5 seconds
    setTimeout(() => setUploadError(null), 5000);
  };

  const handleDeleteFile = async (file: HealthDocument) => {
    if (!confirm(`Are you sure you want to delete ${file.name}?`)) return;
    
    try {
      await deleteFileMutation.mutateAsync(file.id);
    } catch {
      setUploadError("Failed to delete file");
    }
  };

  const handleStartChat = (file: HealthDocument) => {
    // Navigate to chat with this file pre-selected
    navigate(`/chat?file=${file.id}`);
  };

  const formatFileSize = (bytes: number) => {
    return healthDataService.formatFileSize(bytes);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getStatusBadge = (status: string) => {
    const statusStyles = {
      uploading: "bg-blue-100 text-blue-800",
      processing: "bg-yellow-100 text-yellow-800",
      extracting: "bg-orange-100 text-orange-800",
      ready: "bg-green-100 text-green-800",
      failed: "bg-red-100 text-red-800",
    };

    return (
      <span
        className={`px-2 py-1 rounded-full text-xs font-medium ${
          statusStyles[status as keyof typeof statusStyles] || "bg-gray-100 text-gray-800"
        }`}
      >
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Upload Health Data</h1>
          <p className="mt-2 text-gray-600">
            Upload your health data files (VCF, PDF, CSV, TXT) to start analyzing with AI
          </p>
        </div>

        {/* Status Messages */}
        {uploadSuccess && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-md">
            <div className="flex items-center">
              <div className="w-5 h-5 text-green-500 mr-3">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <p className="text-green-700">{uploadSuccess}</p>
            </div>
          </div>
        )}

        {uploadError && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
            <div className="flex items-center">
              <div className="w-5 h-5 text-red-500 mr-3">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <p className="text-red-700">{uploadError}</p>
            </div>
          </div>
        )}

        {/* File Upload */}
        <div className="mb-12">
          <FileUpload
            onUploadSuccess={handleUploadSuccess}
            onUploadError={handleUploadError}
          />
        </div>

        {/* Uploaded Files */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">
              Your Files ({uploadedFiles.length})
            </h2>
            {uploadedFiles.some(f => f.status === "ready") && (
              <Link
                to="/chat"
                className="inline-flex items-center px-4 py-2 bg-blue-500 text-white text-sm font-medium rounded-md hover:bg-blue-600 transition-colors"
              >
                <div className="w-4 h-4 mr-2">
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                    />
                  </svg>
                </div>
                Start Chatting
              </Link>
            )}
          </div>

          {isLoading ? (
            <div className="space-y-4">
              {[...Array(2)].map((_, i) => (
                <div key={i} className="bg-white border border-gray-200 rounded-lg p-6">
                  <div className="animate-pulse">
                    <div className="flex justify-between items-start mb-4">
                      <div className="h-4 bg-gray-300 rounded w-48"></div>
                      <div className="h-6 bg-gray-300 rounded w-16"></div>
                    </div>
                    <div className="space-y-2">
                      <div className="h-3 bg-gray-300 rounded w-32"></div>
                      <div className="h-3 bg-gray-300 rounded w-24"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : uploadedFiles.length === 0 ? (
            <div className="bg-white border-2 border-dashed border-gray-300 rounded-lg p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 text-gray-400">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No files uploaded yet</h3>
              <p className="text-gray-500">Upload your first health data file to get started</p>
            </div>
          ) : (
            <div className="space-y-4">
              {uploadedFiles.map((file) => (
                <div
                  key={file.id}
                  className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-medium text-gray-900">{file.name}</h3>
                      <div className="mt-2 space-y-1 text-sm text-gray-500">
                        <div className="flex items-center space-x-4">
                          <span>📁 {formatFileSize(file.size)}</span>
                          <span>📅 {formatDate(file.uploadDate)}</span>
                          {file.fileType === 'vcf' && file.sampleCount && (
                            <span>👥 {file.sampleCount} samples</span>
                          )}
                          {file.fileType === 'vcf' && file.variantCount && (
                            <span>🧬 {file.variantCount.toLocaleString()} variants</span>
                          )}
                          {(file.fileType === 'pdf' || file.fileType === 'csv' || file.fileType === 'txt') && (
                            <>
                              <span>
                                {(() => {
                                  const textFile = file as TextBasedDocument;
                                  const docType = DOCUMENT_TYPES[textFile.documentType];
                                  return (
                                    <>
                                      {docType?.icon}{' '}
                                      {docType?.label || `${file.fileType.toUpperCase()} Document`}
                                    </>
                                  );
                                })()}
                              </span>
                              {file.fileType === 'pdf' && (file as PDFReport).pageCount && (
                                <span>📄 {(file as PDFReport).pageCount} pages</span>
                              )}
                              {file.fileType === 'csv' && (file as CSVFile).rowCount && (
                                <span>📊 {(file as CSVFile).rowCount} rows</span>
                              )}
                              {file.fileType === 'txt' && (file as TXTFile).lineCount && (
                                <span>📝 {(file as TXTFile).lineCount} lines</span>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      {getStatusBadge(file.status)}
                      <div className="flex space-x-2">
                        {file.status === "ready" && (
                          <button
                            onClick={() => handleStartChat(file)}
                            className="px-3 py-1 bg-blue-500 text-white text-sm rounded-md hover:bg-blue-600 transition-colors"
                          >
                            Chat
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteFile(file)}
                          disabled={deleteFileMutation.isPending}
                          className="px-3 py-1 bg-red-500 text-white text-sm rounded-md hover:bg-red-600 transition-colors disabled:opacity-50"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>

                  {(file.status === "processing" || file.status === "extracting") && (
                    <div className="mt-4">
                      <div className="flex items-center text-sm text-gray-600 mb-2">
                        <div className="w-4 h-4 animate-spin mr-2">
                          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                            />
                          </svg>
                        </div>
                        {file.status === "extracting" 
                          ? "Extracting text from PDF..." 
                          : "Processing file..."
                        }
                      </div>
                      {file.progress && (
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${file.progress}%` }}
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {file.status === "failed" && file.error && (
                    <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md">
                      <p className="text-sm text-red-700">{file.error}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
};