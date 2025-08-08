import React from "react";
import { Link } from "react-router-dom";
import { AppLayout } from "../components/AppLayout";

export const ChatPage: React.FC = () => {
  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Coming Soon Section */}
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <div className="w-24 h-24 mx-auto mb-6 text-green-500">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
              />
            </svg>
          </div>

          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            AI Chat Coming Soon
          </h2>

          <p className="text-gray-600 mb-8 max-w-2xl mx-auto">
            We're developing an intelligent chat system that will let you ask
            questions about your health data. Upload your files first, then chat
            with AI to gain insights from your genetic data, medical reports,
            and health records.
          </p>

          {/* Feature Preview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="p-6 border border-gray-200 rounded-lg">
              <div className="text-3xl mb-3">🤖</div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Smart Analysis
              </h3>
              <p className="text-sm text-gray-600">
                AI-powered insights from your genetic and health data
              </p>
            </div>

            <div className="p-6 border border-gray-200 rounded-lg">
              <div className="text-3xl mb-3">💬</div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Natural Conversation
              </h3>
              <p className="text-sm text-gray-600">
                Ask questions in plain English about your health information
              </p>
            </div>

            <div className="p-6 border border-gray-200 rounded-lg">
              <div className="text-3xl mb-3">🔒</div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Private & Secure
              </h3>
              <p className="text-sm text-gray-600">
                Your health data stays private and secure at all times
              </p>
            </div>
          </div>

          {/* Example Questions */}
          <div className="bg-gray-50 rounded-lg p-6 mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Example Questions You Could Ask:
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
              <div className="space-y-2">
                <p className="text-sm text-gray-600">
                  • "What do my recent lab results show?"
                </p>
                <p className="text-sm text-gray-600">
                  • "Are there any genetic variants I should know about?"
                </p>
                <p className="text-sm text-gray-600">
                  • "How have my health metrics changed over time?"
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-gray-600">
                  • "What should I discuss with my doctor?"
                </p>
                <p className="text-sm text-gray-600">
                  • "Are there any patterns in my health data?"
                </p>
                <p className="text-sm text-gray-600">
                  • "What preventive measures should I consider?"
                </p>
              </div>
            </div>
          </div>

          {/* CTA */}
          <div className="space-y-4">
            <div className="inline-flex items-center px-4 py-2 bg-green-50 border border-green-200 rounded-full">
              <div className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></div>
              <span className="text-sm font-medium text-green-700">
                AI Chat Feature in Development
              </span>
            </div>

            <div className="mt-6">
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
                Get Ready - Upload Your Data
              </Link>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};
