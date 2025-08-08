import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../hooks/useAuth";
import { AppLayout } from "../components/AppLayout";
import { healthDataService } from "../services/health";

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();

  // Fetch user's uploaded files
  const { data: uploadedFiles = [], isLoading: isLoadingFiles } = useQuery({
    queryKey: ["uploaded-files"],
    queryFn: () => healthDataService.getUploadedFiles(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Fetch user's chat sessions
  const { data: chatSessions = [], isLoading: isLoadingSessions } = useQuery({
    queryKey: ["chat-sessions"],
    queryFn: () => healthDataService.getChatSessions(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const readyFiles = uploadedFiles.filter(f => f.status === "ready");
  const processingFiles = uploadedFiles.filter(f => f.status === "processing");
  const recentChats = chatSessions.slice(0, 3);

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatFileSize = (bytes: number): string => {
    return healthDataService.formatFileSize(bytes);
  };

  return (
    <AppLayout>
      <div className="p-8 bg-gray-50 min-h-full">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800">
            Welcome back{user?.name ? `, ${user.name}` : ""}
          </h1>
          <p className="text-gray-600 mt-2">
            Upload your health data and chat with AI to understand your genetic information
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-blue-500">
            <h3 className="text-gray-500 text-sm uppercase font-semibold">
              Files Uploaded
            </h3>
            {isLoadingFiles ? (
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-24"></div>
              </div>
            ) : (
              <>
                <p className="text-3xl font-bold">{uploadedFiles.length}</p>
                <p className="text-gray-600 text-sm mt-2">
                  {readyFiles.length} ready, {processingFiles.length} processing
                </p>
              </>
            )}
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-green-500">
            <h3 className="text-gray-500 text-sm uppercase font-semibold">
              Chat Sessions
            </h3>
            {isLoadingSessions ? (
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-24"></div>
              </div>
            ) : (
              <>
                <p className="text-3xl font-bold">{chatSessions.length}</p>
                <p className="text-gray-600 text-sm mt-2">
                  {chatSessions.reduce((acc, session) => acc + session.messages.length, 0)} total messages
                </p>
              </>
            )}
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-purple-500">
            <h3 className="text-gray-500 text-sm uppercase font-semibold">
              Data Ready
            </h3>
            <p className="text-3xl font-bold">
              {readyFiles.reduce((acc, file) => acc + (file.variantCount || 0), 0).toLocaleString()}
            </p>
            <p className="text-gray-600 text-sm mt-2">
              Genetic variants available for analysis
            </p>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Recent Files */}
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="px-6 py-4 bg-blue-600 text-white flex justify-between items-center">
              <h2 className="text-xl font-semibold">Recent Files</h2>
              <Link
                to="/upload"
                className="text-sm text-blue-100 hover:text-white underline"
              >
                View All
              </Link>
            </div>

            {isLoadingFiles ? (
              <div className="p-4">
                <div className="animate-pulse space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="flex justify-between items-center py-2">
                      <div className="flex-1">
                        <div className="h-4 bg-gray-200 rounded mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                      </div>
                      <div className="h-6 bg-gray-200 rounded w-16"></div>
                    </div>
                  ))}
                </div>
              </div>
            ) : uploadedFiles.length === 0 ? (
              <div className="p-6 text-center">
                <div className="w-12 h-12 mx-auto mb-4 text-gray-300">
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                    />
                  </svg>
                </div>
                <p className="text-gray-500 mb-3">No files uploaded yet</p>
                <Link
                  to="/upload"
                  className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
                >
                  Upload Your First File
                </Link>
              </div>
            ) : (
              <div className="p-4">
                <div className="space-y-3">
                  {uploadedFiles.slice(0, 3).map((file) => (
                    <div
                      key={file.id}
                      className="flex justify-between items-center p-3 border border-gray-200 rounded-lg hover:shadow-sm transition-shadow"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {file.name}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {formatFileSize(file.size)} • {formatDate(file.uploadDate)}
                        </p>
                        {file.variantCount && (
                          <p className="text-xs text-gray-400">
                            {file.variantCount.toLocaleString()} variants
                          </p>
                        )}
                      </div>
                      <div className="flex items-center space-x-2">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            file.status === "ready"
                              ? "bg-green-100 text-green-800"
                              : file.status === "processing"
                              ? "bg-yellow-100 text-yellow-800"
                              : file.status === "failed"
                              ? "bg-red-100 text-red-800"
                              : "bg-blue-100 text-blue-800"
                          }`}
                        >
                          {file.status.charAt(0).toUpperCase() + file.status.slice(1)}
                        </span>
                        {file.status === "ready" && (
                          <Link
                            to={`/chat?file=${file.id}`}
                            className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                          >
                            Chat
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                {uploadedFiles.length > 3 && (
                  <div className="mt-3 text-center">
                    <Link
                      to="/upload"
                      className="text-blue-600 hover:underline text-sm"
                    >
                      View all {uploadedFiles.length} files
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Recent Chats */}
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="px-6 py-4 bg-green-600 text-white flex justify-between items-center">
              <h2 className="text-xl font-semibold">Recent Chats</h2>
              <Link
                to="/chat"
                className="text-sm text-green-100 hover:text-white underline"
              >
                View All
              </Link>
            </div>

            {isLoadingSessions ? (
              <div className="p-4">
                <div className="animate-pulse space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="flex justify-between items-center py-2">
                      <div className="flex-1">
                        <div className="h-4 bg-gray-200 rounded mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                      </div>
                      <div className="h-6 bg-gray-200 rounded w-16"></div>
                    </div>
                  ))}
                </div>
              </div>
            ) : chatSessions.length === 0 ? (
              <div className="p-6 text-center">
                <div className="w-12 h-12 mx-auto mb-4 text-gray-300">
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                    />
                  </svg>
                </div>
                <p className="text-gray-500 mb-3">No chat sessions yet</p>
                {readyFiles.length > 0 ? (
                  <Link
                    to="/chat"
                    className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
                  >
                    Start Your First Chat
                  </Link>
                ) : (
                  <p className="text-xs text-gray-400">Upload files first to start chatting</p>
                )}
              </div>
            ) : (
              <div className="p-4">
                <div className="space-y-3">
                  {recentChats.map((session) => (
                    <div
                      key={session.id}
                      className="p-3 border border-gray-200 rounded-lg hover:shadow-sm transition-shadow"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <p className="text-sm font-medium text-gray-900 truncate flex-1 mr-2">
                          {session.name}
                        </p>
                        <Link
                          to={`/chat`}
                          className="text-xs text-green-600 hover:text-green-800 font-medium"
                        >
                          Open
                        </Link>
                      </div>
                      <div className="flex justify-between items-center text-xs text-gray-500">
                        <span>{session.messages.length} messages</span>
                        <span>{formatDate(session.updatedAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>
                {chatSessions.length > 3 && (
                  <div className="mt-3 text-center">
                    <Link
                      to="/chat"
                      className="text-green-600 hover:underline text-sm"
                    >
                      View all {chatSessions.length} chats
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Link
            to="/upload"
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
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                />
              </svg>
            </div>
            <h3 className="font-semibold text-gray-800">Upload Data</h3>
            <p className="text-sm text-gray-600">
              Upload VCF files to analyze your genetic information
            </p>
          </Link>

          <Link
            to="/chat"
            className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow border-2 border-transparent hover:border-green-500"
          >
            <div className="text-green-600 mb-3">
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
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                />
              </svg>
            </div>
            <h3 className="font-semibold text-gray-800">Chat with AI</h3>
            <p className="text-sm text-gray-600">
              Ask questions about your health data and get insights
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
              Learn how to use the platform and understand your data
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
                About Your Health Data Platform
              </h3>
              <div className="mt-2 text-sm text-blue-700">
                <p>
                  This platform helps you understand your genetic information through AI:
                </p>
                <ul className="mt-2 ml-4 list-disc space-y-1">
                  <li>
                    <strong>Upload VCF files</strong> - Your genetic data in standard format
                  </li>
                  <li>
                    <strong>AI Analysis</strong> - Get insights and answers about your genetics
                  </li>
                  <li>
                    <strong>Privacy First</strong> - Your data stays secure and private
                  </li>
                  <li>
                    <strong>Easy to Use</strong> - No technical expertise required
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