import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSearchParams, Link } from "react-router-dom";
import { AppLayout } from "../components/AppLayout";
import { ChatInterface } from "../components/ChatInterface";
import { healthDataService } from "../services/health";
import type { ChatSession, PDFReport, CSVFile, TXTFile } from "../types/health";

export const ChatPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const [selectedFileIds, setSelectedFileIds] = useState<string[]>([]);
  const [activeChatSession, setActiveChatSession] = useState<ChatSession | null>(null);
  const [showNewSessionDialog, setShowNewSessionDialog] = useState(false);
  const [newSessionName, setNewSessionName] = useState("");

  // Get file ID from URL params if present
  const fileIdFromUrl = searchParams.get("file");

  // Fetch uploaded files
  const { data: uploadedFiles = [], isLoading: isLoadingFiles } = useQuery({
    queryKey: ["uploaded-files"],
    queryFn: () => healthDataService.getUploadedFiles(),
    staleTime: 5 * 60 * 1000,
  });

  // Fetch chat sessions
  const { data: chatSessions = [], isLoading: isLoadingSessions } = useQuery({
    queryKey: ["chat-sessions"],
    queryFn: () => healthDataService.getChatSessions(),
    staleTime: 2 * 60 * 1000,
  });

  // Create new session mutation
  const createSessionMutation = useMutation({
    mutationFn: (data: { name: string; fileIds: string[] }) =>
      healthDataService.createChatSession(data.name, data.fileIds),
    onSuccess: (session) => {
      queryClient.invalidateQueries({ queryKey: ["chat-sessions"] });
      setActiveChatSession(session);
      setShowNewSessionDialog(false);
      setNewSessionName("");
    },
  });

  // Set initial file selection from URL
  useEffect(() => {
    if (fileIdFromUrl && uploadedFiles.length > 0) {
      const file = uploadedFiles.find(f => f.id === fileIdFromUrl);
      if (file && file.status === "ready") {
        setSelectedFileIds([fileIdFromUrl]);
      }
    }
  }, [fileIdFromUrl, uploadedFiles]);

  // Auto-create session if we have files but no active session
  useEffect(() => {
    if (selectedFileIds.length > 0 && !activeChatSession && !isLoadingSessions) {
      const readyFiles = uploadedFiles.filter(
        f => selectedFileIds.includes(f.id) && f.status === "ready"
      );
      if (readyFiles.length > 0) {
        const defaultName = `Chat about ${readyFiles.map(f => f.name).join(", ")}`;
        createSessionMutation.mutate({ name: defaultName, fileIds: selectedFileIds });
      }
    }
  }, [selectedFileIds, activeChatSession, uploadedFiles, isLoadingSessions, createSessionMutation]);

  const readyFiles = uploadedFiles.filter(f => f.status === "ready");

  const handleFileToggle = (fileId: string) => {
    setSelectedFileIds(prev => 
      prev.includes(fileId) 
        ? prev.filter(id => id !== fileId)
        : [...prev, fileId]
    );
  };

  const handleCreateNewSession = () => {
    if (selectedFileIds.length === 0) {
      alert("Please select at least one file");
      return;
    }
    
    if (!newSessionName.trim()) {
      const selectedFiles = uploadedFiles.filter(f => selectedFileIds.includes(f.id));
      setNewSessionName(`Chat about ${selectedFiles.map(f => f.name).join(", ")}`);
      return;
    }

    createSessionMutation.mutate({ 
      name: newSessionName.trim(), 
      fileIds: selectedFileIds 
    });
  };

  const handleSessionSelect = (session: ChatSession) => {
    setActiveChatSession(session);
    setSelectedFileIds(session.activeFiles);
  };

  const handleSessionUpdate = (updatedSession: ChatSession) => {
    setActiveChatSession(updatedSession);
    queryClient.invalidateQueries({ queryKey: ["chat-sessions"] });
  };

  if (readyFiles.length === 0) {
    return (
      <AppLayout>
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="text-center py-12">
            <div className="w-24 h-24 mx-auto mb-6 text-gray-300">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">No Data Available for Chat</h2>
            <p className="text-gray-600 mb-8">
              You need to upload and process health data files (VCF, PDF, CSV, TXT) before you can start chatting.
            </p>
            <Link
              to="/upload"
              className="inline-flex items-center px-6 py-3 bg-blue-500 text-white font-medium rounded-md hover:bg-blue-600 transition-colors"
            >
              <div className="w-5 h-5 mr-2">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                  />
                </svg>
              </div>
              Upload Health Data
            </Link>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="flex h-full">
        {/* Sidebar */}
        <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
          {/* Header */}
          <div className="p-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">AI Chat</h2>
            <p className="text-sm text-gray-600 mt-1">
              Ask questions about your health data
            </p>
          </div>

          {/* File Selection */}
          <div className="p-4 border-b border-gray-200">
            <h3 className="text-sm font-medium text-gray-900 mb-3">Select Files</h3>
            {isLoadingFiles ? (
              <div className="space-y-2">
                {[...Array(2)].map((_, i) => (
                  <div key={i} className="flex items-center p-2 animate-pulse">
                    <div className="w-4 h-4 bg-gray-300 rounded mr-3"></div>
                    <div className="h-4 bg-gray-300 rounded flex-1"></div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {readyFiles.map((file) => (
                  <label key={file.id} className="flex items-center p-2 hover:bg-gray-50 rounded cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedFileIds.includes(file.id)}
                      onChange={() => handleFileToggle(file.id)}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <div className="ml-3 flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {file.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {file.fileType === 'vcf' && file.sampleCount 
                          ? `${file.sampleCount} samples` 
                          : file.fileType === 'pdf' && (file as PDFReport).pageCount
                            ? `${(file as PDFReport).pageCount} pages`
                            : file.fileType === 'csv' && (file as CSVFile).rowCount
                            ? `${(file as CSVFile).rowCount} rows`
                            : file.fileType === 'txt' && (file as TXTFile).lineCount
                            ? `${(file as TXTFile).lineCount} lines`
                            : "Ready"
                        }
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            )}

            {selectedFileIds.length > 0 && !activeChatSession && (
              <button
                onClick={() => setShowNewSessionDialog(true)}
                className="w-full mt-3 px-3 py-2 bg-blue-500 text-white text-sm font-medium rounded-md hover:bg-blue-600 transition-colors"
              >
                Start New Chat
              </button>
            )}
          </div>

          {/* Chat Sessions */}
          <div className="flex-1 overflow-y-auto">
            <div className="p-4">
              <h3 className="text-sm font-medium text-gray-900 mb-3">Recent Chats</h3>
              {isLoadingSessions ? (
                <div className="space-y-2">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="p-3 animate-pulse">
                      <div className="h-4 bg-gray-300 rounded mb-2"></div>
                      <div className="h-3 bg-gray-300 rounded w-2/3"></div>
                    </div>
                  ))}
                </div>
              ) : chatSessions.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">
                  No chat sessions yet
                </p>
              ) : (
                <div className="space-y-2">
                  {chatSessions.map((session) => (
                    <button
                      key={session.id}
                      onClick={() => handleSessionSelect(session)}
                      className={`w-full text-left p-3 rounded-lg transition-colors ${
                        activeChatSession?.id === session.id
                          ? "bg-blue-50 border-blue-200 border"
                          : "hover:bg-gray-50"
                      }`}
                    >
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {session.name}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {session.messages.length} messages • {new Date(session.updatedAt).toLocaleDateString()}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col min-h-0">
          {activeChatSession ? (
            <ChatInterface
              session={activeChatSession}
              availableFiles={uploadedFiles}
              onSessionUpdate={handleSessionUpdate}
              className="h-full"
            />
          ) : (
            <div className="flex-1 flex items-center justify-center bg-gray-50">
              <div className="text-center max-w-md">
                <div className="w-16 h-16 mx-auto mb-6 text-gray-300">
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                    />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Ready to analyze your data?
                </h3>
                <p className="text-gray-600 mb-6">
                  Select files from the sidebar and start a new chat to begin asking questions about your health data.
                </p>
                {selectedFileIds.length > 0 && (
                  <button
                    onClick={() => setShowNewSessionDialog(true)}
                    className="inline-flex items-center px-4 py-2 bg-blue-500 text-white font-medium rounded-md hover:bg-blue-600 transition-colors"
                  >
                    Start New Chat
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* New Session Dialog */}
        {showNewSessionDialog && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-96 max-w-full mx-4">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Start New Chat</h3>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Chat Name
                </label>
                <input
                  type="text"
                  value={newSessionName}
                  onChange={(e) => setNewSessionName(e.target.value)}
                  placeholder="Enter a name for this chat..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="mb-6">
                <p className="text-sm text-gray-700 mb-2">Selected files:</p>
                <div className="space-y-1">
                  {selectedFileIds.map(fileId => {
                    const file = uploadedFiles.find(f => f.id === fileId);
                    return file ? (
                      <div key={fileId} className="text-sm text-gray-600">
                        • {file.name}
                      </div>
                    ) : null;
                  })}
                </div>
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={() => {
                    setShowNewSessionDialog(false);
                    setNewSessionName("");
                  }}
                  className="flex-1 px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateNewSession}
                  disabled={createSessionMutation.isPending}
                  className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 disabled:opacity-50 transition-colors"
                >
                  {createSessionMutation.isPending ? "Creating..." : "Start Chat"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
};