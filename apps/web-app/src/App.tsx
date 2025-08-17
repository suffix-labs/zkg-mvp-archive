import React, { Suspense } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContextProvider";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AdminProtectedRoute } from "./components/AdminProtectedRoute";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";

// Lazy load heavy pages
const DashboardPage = React.lazy(() => import("./pages/DashboardPage"));
const UploadPage = React.lazy(() => import("./pages/UploadPage"));
const ChatPage = React.lazy(() => import("./pages/ChatPage"));
const AdminDashboardPage = React.lazy(
  () => import("./pages/AdminDashboardPage"),
);

// Create a client for TanStack Query
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes garbage collection
      refetchOnMount: true, // Enable smart refetching on mount
    },
  },
});

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AuthProvider>
            <Router>
              <div className="min-h-screen bg-gray-50">
                <Routes>
                  {/* Public routes */}
                  <Route
                    path="/"
                    element={
                      <ErrorBoundary>
                        <LoginPage />
                      </ErrorBoundary>
                    }
                  />
                  <Route
                    path="/register"
                    element={
                      <ErrorBoundary>
                        <RegisterPage />
                      </ErrorBoundary>
                    }
                  />

                  {/* Protected routes */}
                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedRoute>
                        <ErrorBoundary>
                          <Suspense
                            fallback={
                              <div className="flex items-center justify-center min-h-screen">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                              </div>
                            }
                          >
                            <DashboardPage />
                          </Suspense>
                        </ErrorBoundary>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/upload"
                    element={
                      <ProtectedRoute>
                        <ErrorBoundary>
                          <Suspense
                            fallback={
                              <div className="flex items-center justify-center min-h-screen">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                              </div>
                            }
                          >
                            <UploadPage />
                          </Suspense>
                        </ErrorBoundary>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/chat"
                    element={
                      <ProtectedRoute>
                        <ErrorBoundary>
                          <Suspense
                            fallback={
                              <div className="flex items-center justify-center min-h-screen">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                              </div>
                            }
                          >
                            <ChatPage />
                          </Suspense>
                        </ErrorBoundary>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin"
                    element={
                      <AdminProtectedRoute>
                        <ErrorBoundary>
                          <Suspense
                            fallback={
                              <div className="flex items-center justify-center min-h-screen">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                              </div>
                            }
                          >
                            <AdminDashboardPage />
                          </Suspense>
                        </ErrorBoundary>
                      </AdminProtectedRoute>
                    }
                  />
                </Routes>
              </div>
            </Router>
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
