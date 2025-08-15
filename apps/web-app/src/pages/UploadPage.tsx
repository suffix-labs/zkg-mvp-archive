import React from "react";
import { AppLayout } from "../components/AppLayout";

const UploadPage: React.FC = () => {
  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Upload Health Data
          </h1>
          <p className="mt-2 text-gray-600">
            Upload your health data files (VCF, PDF, CSV, TXT) to start
            analyzing with AI
          </p>
        </div>

        {/* Coming Soon Section */}
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <div className="w-24 h-24 mx-auto mb-6 text-blue-500">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>
          </div>

          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            File Upload Coming Soon
          </h2>

          <p className="text-gray-600 mb-8 max-w-2xl mx-auto">
            We're building a powerful file upload system that will support VCF
            files for genetic data, PDF medical reports, CSV datasets, and TXT
            clinical notes. All your health data will be processed and made
            available for AI-powered analysis.
          </p>

          {/* Feature Preview */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="p-6 border border-gray-200 rounded-lg">
              <div className="text-3xl mb-3">🧬</div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Genetic Data
              </h3>
              <p className="text-sm text-gray-600">
                Upload VCF files with your genetic variants for comprehensive
                genomic analysis
              </p>
            </div>

            <div className="p-6 border border-gray-200 rounded-lg">
              <div className="text-3xl mb-3">📋</div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Medical Reports
              </h3>
              <p className="text-sm text-gray-600">
                PDF lab reports, imaging results, and clinical documentation
              </p>
            </div>

            <div className="p-6 border border-gray-200 rounded-lg">
              <div className="text-3xl mb-3">📊</div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Structured Data
              </h3>
              <p className="text-sm text-gray-600">
                CSV files with lab results, measurements, and health metrics
              </p>
            </div>

            <div className="p-6 border border-gray-200 rounded-lg">
              <div className="text-3xl mb-3">📝</div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Clinical Notes
              </h3>
              <p className="text-sm text-gray-600">
                Text files with doctor notes, treatment plans, and observations
              </p>
            </div>
          </div>

          {/* Status Badge */}
          <div className="inline-flex items-center px-4 py-2 bg-blue-50 border border-blue-200 rounded-full">
            <div className="w-2 h-2 bg-blue-500 rounded-full mr-2 animate-pulse"></div>
            <span className="text-sm font-medium text-blue-700">
              Feature in Development
            </span>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default UploadPage;
