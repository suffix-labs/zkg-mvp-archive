import React, { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { healthDataService } from "../services/health";
import type { VCFFile, UploadProgress } from "../types/health";

interface FileUploadProps {
  onUploadSuccess: (file: VCFFile) => void;
  onUploadError: (error: string) => void;
  className?: string;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  onUploadSuccess,
  onUploadError,
  className = "",
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress | null>(null);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;

    const file = acceptedFiles[0];
    
    // Validate file
    const validation = healthDataService.validateVCFFile(file);
    if (!validation.valid) {
      onUploadError(validation.error || "Invalid file");
      return;
    }

    setIsUploading(true);
    setUploadProgress({
      fileId: "",
      fileName: file.name,
      progress: 0,
      status: "uploading",
    });

    try {
      // Simulate upload progress (in real implementation, this would track actual upload)
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (!prev || prev.progress >= 90) return prev;
          return {
            ...prev,
            progress: prev.progress + 10,
          };
        });
      }, 200);

      const response = await healthDataService.uploadVCFFile({ file });
      
      clearInterval(progressInterval);
      
      setUploadProgress({
        fileId: response.id,
        fileName: file.name,
        progress: 100,
        status: "completed",
      });

      // Get the full file details
      const fileDetails = await healthDataService.getFileDetails(response.id);
      onUploadSuccess(fileDetails);

      // Clear progress after a delay
      setTimeout(() => {
        setUploadProgress(null);
      }, 2000);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Upload failed";
      setUploadProgress(prev => prev ? {
        ...prev,
        status: "failed",
        error: errorMessage,
      } : null);
      onUploadError(errorMessage);
      
      // Clear progress after showing error
      setTimeout(() => {
        setUploadProgress(null);
      }, 3000);
    } finally {
      setIsUploading(false);
    }
  }, [onUploadSuccess, onUploadError]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/octet-stream': ['.vcf', '.vcf.gz'],
      'text/plain': ['.vcf'],
    },
    maxFiles: 1,
    disabled: isUploading,
  });

  return (
    <div className={className}>
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer ${
          isDragActive
            ? "border-blue-500 bg-blue-50"
            : isUploading
            ? "border-gray-300 bg-gray-50 cursor-not-allowed"
            : "border-gray-300 hover:border-gray-400 hover:bg-gray-50"
        }`}
      >
        <input {...getInputProps()} />
        
        {isUploading ? (
          <div className="space-y-4">
            <div className="w-16 h-16 mx-auto text-blue-500">
              <svg
                className="animate-spin"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
            </div>
            <div>
              <p className="text-sm text-gray-600">Uploading...</p>
              {uploadProgress && (
                <div className="mt-2 space-y-1">
                  <p className="text-xs text-gray-500">{uploadProgress.fileName}</p>
                  <div className="w-64 mx-auto bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${uploadProgress.progress}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-500">{uploadProgress.progress}%</p>
                </div>
              )}
            </div>
          </div>
        ) : isDragActive ? (
          <div className="space-y-4">
            <div className="w-16 h-16 mx-auto text-blue-500">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                />
              </svg>
            </div>
            <p className="text-lg font-medium text-blue-600">Drop your VCF file here</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="w-16 h-16 mx-auto text-gray-400">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                />
              </svg>
            </div>
            <div>
              <p className="text-lg font-medium text-gray-900">Upload VCF File</p>
              <p className="text-sm text-gray-500 mt-1">
                Drag and drop your VCF file here, or click to browse
              </p>
              <p className="text-xs text-gray-400 mt-2">
                Supports .vcf and .vcf.gz files up to 100MB
              </p>
            </div>
          </div>
        )}
      </div>

      {uploadProgress?.status === "failed" && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md">
          <div className="flex items-center">
            <div className="w-5 h-5 text-red-500 mr-2">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <p className="text-sm text-red-700">
              {uploadProgress.error || "Upload failed"}
            </p>
          </div>
        </div>
      )}

      {uploadProgress?.status === "completed" && (
        <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-md">
          <div className="flex items-center">
            <div className="w-5 h-5 text-green-500 mr-2">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <p className="text-sm text-green-700">
              File uploaded successfully!
            </p>
          </div>
        </div>
      )}
    </div>
  );
};