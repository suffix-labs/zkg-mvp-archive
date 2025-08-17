import React, { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { AppLayout } from "../components/AppLayout";
import { useAuth } from "../hooks/useAuth";
import {
  useFileUpload,
  useFileList,
  useFileDelete,
} from "../hooks/useFileUpload";

interface FileWithProgress {
  file: File;
  progress: number;
  status: "uploading" | "completed" | "error";
  error?: string;
}

const UploadPage: React.FC = () => {
  const { user } = useAuth();
  const [uploadingFiles, setUploadingFiles] = useState<FileWithProgress[]>([]);

  const uploadMutation = useFileUpload();
  const {
    data: fileListData,
    isLoading: isLoadingFiles,
    error: fileListError,
  } = useFileList();
  const deleteMutation = useFileDelete();

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (!user) return;

      // Add files to uploading state
      const newFiles: FileWithProgress[] = acceptedFiles.map((file) => ({
        file,
        progress: 0,
        status: "uploading" as const,
      }));

      setUploadingFiles((prev) => [...prev, ...newFiles]);

      // Upload files one by one
      for (let i = 0; i < acceptedFiles.length; i++) {
        const file = acceptedFiles[i];
        const fileIndex = uploadingFiles.length + i;

        try {
          // Update progress to show upload starting
          setUploadingFiles((prev) =>
            prev.map((f, idx) =>
              idx === fileIndex ? { ...f, progress: 10 } : f,
            ),
          );

          await uploadMutation.mutateAsync(file);

          // Update file status to completed
          setUploadingFiles((prev) =>
            prev.map((f, idx) =>
              idx === fileIndex
                ? { ...f, progress: 100, status: "completed" }
                : f,
            ),
          );
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Upload failed";

          // Update file status to error
          setUploadingFiles((prev) =>
            prev.map((f, idx) =>
              idx === fileIndex
                ? { ...f, status: "error", error: errorMessage }
                : f,
            ),
          );
        }
      }

      // Clear uploading files after a delay
      setTimeout(() => {
        setUploadingFiles([]);
      }, 3000);
    },
    [user, uploadMutation, uploadingFiles.length],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "text/plain": [".txt"],
      "text/csv": [".csv"],
      "application/pdf": [".pdf"],
      "text/x-vcard": [".vcf"],
      "application/json": [".json"],
      "application/xml": [".xml"],
      "text/xml": [".xml"],
    },
    maxSize: 100 * 1024 * 1024, // 100MB
    multiple: true,
  });

  const deleteFile = async (filename: string) => {
    try {
      await deleteMutation.mutateAsync(filename);
    } catch {
      // Error handling is done in the hook
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Upload Health Data
          </h1>
          <p className="mt-2 text-gray-600">
            Upload your health data files to your secure knowledge store for AI
            analysis
          </p>
        </div>

        {/* Upload Area */}
        <div className="mb-8">
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
              isDragActive
                ? "border-blue-500 bg-blue-50"
                : "border-gray-300 hover:border-gray-400"
            }`}
          >
            <input {...getInputProps()} />
            <div className="w-16 h-16 mx-auto mb-4 text-gray-400">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                />
              </svg>
            </div>
            {isDragActive ? (
              <p className="text-blue-600 font-medium">Drop files here...</p>
            ) : (
              <div>
                <p className="text-gray-900 font-medium mb-2">
                  Drag & drop files here, or click to select
                </p>
                <p className="text-sm text-gray-500">
                  Supports VCF, PDF, CSV, TXT, JSON, XML files up to 100MB each
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Upload Progress */}
        {uploadingFiles.length > 0 && (
          <div className="mb-8">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Uploading Files
            </h3>
            <div className="space-y-3">
              {uploadingFiles.map((fileWithProgress, idx) => (
                <div
                  key={idx}
                  className="bg-white p-4 rounded-lg border border-gray-200"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-900">
                      {fileWithProgress.file.name}
                    </span>
                    <span className="text-sm text-gray-500">
                      {formatFileSize(fileWithProgress.file.size)}
                    </span>
                  </div>

                  {fileWithProgress.status === "uploading" && (
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${fileWithProgress.progress}%` }}
                      ></div>
                    </div>
                  )}

                  {fileWithProgress.status === "completed" && (
                    <div className="flex items-center text-green-600 text-sm">
                      <svg
                        className="w-4 h-4 mr-1"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                      Upload completed
                    </div>
                  )}

                  {fileWithProgress.status === "error" && (
                    <div className="text-red-600 text-sm">
                      <span className="font-medium">Error:</span>{" "}
                      {fileWithProgress.error}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Uploaded Files */}
        <div className="bg-white rounded-lg shadow-md">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-bold text-gray-900">Your Files</h2>
            <p className="text-sm text-gray-600 mt-1">
              Files in your secure knowledge store
            </p>
          </div>

          {isLoadingFiles ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-gray-500 mt-2">Loading your files...</p>
            </div>
          ) : fileListError ? (
            <div className="p-8 text-center text-red-600">
              <p>Failed to load files. Please refresh the page.</p>
            </div>
          ) : !fileListData?.files || fileListData.files.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <div className="w-16 h-16 mx-auto mb-4 text-gray-300">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </div>
              <p className="text-lg font-medium text-gray-900 mb-2">
                No files uploaded yet
              </p>
              <p className="text-sm">
                Upload your first file to get started with AI analysis
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {fileListData.files.map((file, index) => (
                <div
                  key={`${file.id}-${file.filename}-${index}`}
                  className="p-6 flex items-center justify-between"
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                      <svg
                        className="w-6 h-6 text-blue-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.5}
                          d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                        />
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {file.filename}
                      </p>
                      <p className="text-sm text-gray-500">
                        {formatFileSize(file.size)} •{" "}
                        {new Date(file.uploaded_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => window.open(file.spaces_url, "_blank")}
                      className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                    >
                      Download
                    </button>
                    <button
                      onClick={() => deleteFile(file.filename)}
                      disabled={deleteMutation.isPending}
                      className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200 disabled:opacity-50"
                    >
                      {deleteMutation.isPending ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* File Type Info */}
        <div className="mt-8 bg-blue-50 rounded-lg p-6">
          <h3 className="text-lg font-medium text-blue-900 mb-3">
            Supported File Types
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="flex items-center space-x-2">
              <span className="font-medium text-blue-800">VCF:</span>
              <span className="text-blue-700">
                Variant Call Format (genetic data)
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="font-medium text-blue-800">PDF:</span>
              <span className="text-blue-700">
                Medical reports and documents
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="font-medium text-blue-800">CSV:</span>
              <span className="text-blue-700">
                Lab results and structured data
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="font-medium text-blue-800">TXT:</span>
              <span className="text-blue-700">
                Clinical notes and text data
              </span>
            </div>
          </div>
          <p className="text-xs text-blue-600 mt-3">
            Maximum file size: 100MB. All files are stored securely in your
            private knowledge store.
          </p>
        </div>
      </div>
    </AppLayout>
  );
};

export default UploadPage;
