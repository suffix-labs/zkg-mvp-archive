import React, { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { healthDataService } from "../services/health";
import { DOCUMENT_TYPES } from "../utils/textProcessing";
import type { HealthDocument, VCFUploadRequest, TextDocumentUploadRequest, UploadProgress } from "../types/health";

interface FileUploadProps {
  onUploadSuccess: (file: HealthDocument) => void;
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
  const [showDocumentTypeModal, setShowDocumentTypeModal] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [selectedDocumentType, setSelectedDocumentType] = useState<string>("other");

  const processFileUpload = useCallback(async (file: File, fileType: 'vcf' | 'pdf' | 'csv' | 'txt', documentType?: string) => {
    setIsUploading(true);
    setUploadProgress({
      fileId: "",
      fileName: file.name,
      progress: 0,
      status: "uploading",
    });

    try {
      let response;
      
      if (fileType === 'vcf') {
        const vcfRequest: VCFUploadRequest = { file };
        response = await healthDataService.uploadVCFFile(vcfRequest);
      } else {
        const textDocRequest: TextDocumentUploadRequest = { 
          file, 
          documentType: (documentType as TextDocumentUploadRequest['documentType']) || 'other' 
        };
        
        // Show processing status for text-based documents
        setUploadProgress(prev => prev ? {
          ...prev,
          status: "processing",
        } : null);
        
        response = await healthDataService.uploadTextDocument(textDocRequest);
      }
      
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

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;

    const file = acceptedFiles[0];
    
    // Validate file
    const validation = await healthDataService.validateHealthDocument(file);
    if (!validation.valid) {
      onUploadError(validation.error || "Invalid file");
      return;
    }

    // For text-based documents (PDF, CSV, TXT), show document type selection modal
    if (validation.fileType === 'pdf' || validation.fileType === 'csv' || validation.fileType === 'txt') {
      setPendingFile(file);
      
      // Try to auto-detect document type from filename
      const filename = file.name.toLowerCase();
      if (filename.includes('lab')) {
        setSelectedDocumentType('lab_report');
      } else if (filename.includes('imaging') || filename.includes('xray') || filename.includes('mri')) {
        setSelectedDocumentType('imaging');
      } else if (filename.includes('genetic')) {
        setSelectedDocumentType('genetic_test');
      } else if (filename.includes('data') || filename.includes('dataset') || validation.fileType === 'csv') {
        setSelectedDocumentType('dataset');
      } else if (filename.includes('note') || validation.fileType === 'txt') {
        setSelectedDocumentType('notes');
      } else {
        setSelectedDocumentType('other');
      }
      
      setShowDocumentTypeModal(true);
      return;
    }

    // For VCF files, upload directly
    void processFileUpload(file, validation.fileType!);
  }, [onUploadError, processFileUpload]);

  const handleConfirmUpload = async () => {
    if (!pendingFile) return;
    
    setShowDocumentTypeModal(false);
    const filename = pendingFile.name.toLowerCase();
    let fileType: 'pdf' | 'csv' | 'txt';
    
    if (filename.endsWith('.pdf')) {
      fileType = 'pdf';
    } else if (filename.endsWith('.csv')) {
      fileType = 'csv';
    } else if (filename.endsWith('.txt')) {
      fileType = 'txt';
    } else {
      fileType = 'pdf'; // fallback
    }
    
    void processFileUpload(pendingFile, fileType, selectedDocumentType);
    setPendingFile(null);
  };

  const handleCancelUpload = () => {
    setShowDocumentTypeModal(false);
    setPendingFile(null);
    setSelectedDocumentType('other');
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/octet-stream': ['.vcf', '.vcf.gz'],
      'text/plain': ['.vcf', '.txt'],
      'application/pdf': ['.pdf'],
      'text/csv': ['.csv'],
      'application/csv': ['.csv'],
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
            <p className="text-lg font-medium text-blue-600">Drop your files here</p>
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
              <p className="text-lg font-medium text-gray-900">Upload Health Data</p>
              <p className="text-sm text-gray-500 mt-1">
                Drag and drop your files here, or click to browse
              </p>
              <p className="text-xs text-gray-400 mt-2">
                Supports VCF (.vcf, .vcf.gz), PDF (.pdf), CSV (.csv), and TXT (.txt) files
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Document Type Selection Modal */}
      {showDocumentTypeModal && pendingFile && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg w-full max-w-md max-h-[90vh] flex flex-col">
            {/* Header - Fixed */}
            <div className="p-6 pb-4 border-b border-gray-200 flex-shrink-0">
              <h3 className="text-lg font-medium text-gray-900">
                Select Document Type
              </h3>
              <p className="text-sm text-gray-600 mt-2">
                What type of medical document is "{pendingFile.name}"?
              </p>
            </div>
            
            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-6 py-4">
              <div className="space-y-3">
                {Object.entries(DOCUMENT_TYPES).map(([key, info]) => {
                  // Filter document types based on file type if available
                  const filename = pendingFile?.name.toLowerCase() || '';
                  const fileType = filename.endsWith('.pdf') ? 'pdf' : 
                                  filename.endsWith('.csv') ? 'csv' : 
                                  filename.endsWith('.txt') ? 'txt' : null;
                  
                  // Show only relevant document types for the file type, but always show 'other'
                  if (info.fileTypes && fileType && !info.fileTypes.includes(fileType) && key !== 'other') {
                    return null;
                  }
                  
                  return (
                    <label key={key} className="flex items-start p-3 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                      <input
                        type="radio"
                        name="documentType"
                        value={key}
                        checked={selectedDocumentType === key}
                        onChange={(e) => setSelectedDocumentType(e.target.value)}
                        className="w-4 h-4 text-blue-600 mt-1 flex-shrink-0"
                      />
                      <div className="ml-3 flex-1 min-w-0">
                        <div className="flex items-center">
                          <span className="text-lg mr-2 flex-shrink-0">{info.icon}</span>
                          <span className="text-sm font-medium text-gray-900">
                            {info.label}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                          {info.description}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Footer - Fixed */}
            <div className="p-6 pt-4 border-t border-gray-200 flex-shrink-0">
              <div className="flex space-x-3">
                <button
                  onClick={handleCancelUpload}
                  className="flex-1 px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmUpload}
                  className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors"
                >
                  Upload
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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