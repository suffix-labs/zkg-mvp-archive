import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { AppLayout } from "../components/AppLayout";

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <AppLayout>
      <div className="p-8 bg-gray-50 min-h-full">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800">
            Welcome back{user?.name ? `, ${user.name}` : ""}
          </h1>
          <p className="text-gray-600 mt-2">
            Your personal health data platform is being built. Get ready to
            upload and analyze your health information with AI.
          </p>
        </div>

        {/* Quick Stats - Static Preview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-blue-500">
            <h3 className="text-gray-500 text-sm uppercase font-semibold">
              Files Ready
            </h3>
            <div className="flex items-baseline">
              <p className="text-3xl font-bold text-gray-400">0</p>
              <span className="ml-2 text-sm text-gray-400">files uploaded</span>
            </div>
            <p className="text-gray-500 text-sm mt-2">
              Upload feature coming soon
            </p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-green-500">
            <h3 className="text-gray-500 text-sm uppercase font-semibold">
              AI Chats
            </h3>
            <div className="flex items-baseline">
              <p className="text-3xl font-bold text-gray-400">0</p>
              <span className="ml-2 text-sm text-gray-400">conversations</span>
            </div>
            <p className="text-gray-500 text-sm mt-2">
              Chat feature in development
            </p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-purple-500">
            <h3 className="text-gray-500 text-sm uppercase font-semibold">
              Health Insights
            </h3>
            <div className="flex items-baseline">
              <p className="text-3xl font-bold text-gray-400">0</p>
              <span className="ml-2 text-sm text-gray-400">
                insights generated
              </span>
            </div>
            <p className="text-gray-500 text-sm mt-2">
              AI analysis coming soon
            </p>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Recent Files - Coming Soon */}
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="px-6 py-4 bg-blue-600 text-white flex justify-between items-center">
              <h2 className="text-xl font-semibold">Your Health Files</h2>
              <Link
                to="/upload"
                className="text-sm text-blue-100 hover:text-white underline"
              >
                Upload Files
              </Link>
            </div>

            <div className="p-6 text-center">
              <div className="w-16 h-16 mx-auto mb-4 text-gray-300">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                  />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No files uploaded yet
              </h3>
              <p className="text-gray-500 mb-4">
                Upload your health data files to get started with AI analysis
              </p>
              <div className="space-y-2 text-sm text-gray-600">
                <p>📄 PDF medical reports</p>
                <p>🧬 VCF genetic data files</p>
                <p>📊 CSV lab results</p>
                <p>📝 TXT clinical notes</p>
              </div>
            </div>
          </div>

          {/* Recent Chats - Coming Soon */}
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="px-6 py-4 bg-green-600 text-white flex justify-between items-center">
              <h2 className="text-xl font-semibold">AI Chat Sessions</h2>
              <Link
                to="/chat"
                className="text-sm text-green-100 hover:text-white underline"
              >
                Start Chat
              </Link>
            </div>

            <div className="p-6 text-center">
              <div className="w-16 h-16 mx-auto mb-4 text-gray-300">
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
                No chat sessions yet
              </h3>
              <p className="text-gray-500 mb-4">
                Chat with AI about your health data once you upload files
              </p>
              <div className="space-y-2 text-sm text-gray-600">
                <p>💬 Ask questions about your data</p>
                <p>🤖 Get AI-powered insights</p>
                <p>📈 Understand trends and patterns</p>
                <p>🔒 All conversations are private</p>
              </div>
            </div>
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
            <h3 className="font-semibold text-gray-800">Upload Health Data</h3>
            <p className="text-sm text-gray-600">
              Upload VCF, PDF, CSV, or TXT files with your health data
            </p>
            <div className="mt-2 inline-flex items-center text-xs text-blue-600">
              <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mr-1"></div>
              Coming Soon
            </div>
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
            <div className="mt-2 inline-flex items-center text-xs text-green-600">
              <div className="w-1.5 h-1.5 bg-green-500 rounded-full mr-1"></div>
              In Development
            </div>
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
            <div className="mt-2 inline-flex items-center text-xs text-gray-500">
              <div className="w-1.5 h-1.5 bg-gray-400 rounded-full mr-1"></div>
              Available Now
            </div>
          </div>
        </div>

        {/* Platform Overview */}
        <div className="mt-8 bg-gradient-to-r from-blue-50 to-green-50 border border-blue-200 rounded-lg p-6">
          <div className="flex items-center mb-4">
            <svg
              className="h-6 w-6 text-blue-500 mr-3"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                clipRule="evenodd"
              />
            </svg>
            <h3 className="text-lg font-medium text-gray-800">
              Your Personal Health Data Platform
            </h3>
          </div>
          <div className="text-gray-700">
            <p className="mb-4">
              We're building a comprehensive platform that helps you understand
              your health through AI:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <ul className="space-y-2">
                <li className="flex items-center">
                  <span className="w-2 h-2 bg-blue-500 rounded-full mr-3"></span>
                  <strong>Secure File Upload</strong> - Multiple health data
                  formats supported
                </li>
                <li className="flex items-center">
                  <span className="w-2 h-2 bg-green-500 rounded-full mr-3"></span>
                  <strong>AI-Powered Analysis</strong> - Get insights from your
                  data
                </li>
              </ul>
              <ul className="space-y-2">
                <li className="flex items-center">
                  <span className="w-2 h-2 bg-purple-500 rounded-full mr-3"></span>
                  <strong>Privacy First</strong> - Your data stays secure and
                  private
                </li>
                <li className="flex items-center">
                  <span className="w-2 h-2 bg-orange-500 rounded-full mr-3"></span>
                  <strong>Easy to Use</strong> - No technical expertise required
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};
