import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { LoginLayout } from "../components/LoginLayout";

export const RegisterPage: React.FC = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const { registerMutation, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate("/dashboard");
    }
  }, [isAuthenticated, navigate]);

  const clearError = () => {
    registerMutation.reset();
  };

  const validateForm = (): boolean => {
    if (!name.trim()) {
      return false;
    }

    if (!email.trim()) {
      return false;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return false;
    }

    if (!password.trim()) {
      return false;
    }

    if (password.length < 6) {
      return false;
    }

    if (!confirmPassword.trim()) {
      return false;
    }

    if (password !== confirmPassword) {
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    registerMutation.mutate({
      name: name.trim(),
      email: email.trim(),
      password: password.trim(),
    });
  };

  const getErrorMessage = (): string | null => {
    if (!registerMutation.isError) return null;

    if (!name.trim()) return "Full name is required";
    if (!email.trim()) return "Email is required";

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return "Please enter a valid email address";

    if (!password.trim()) return "Password is required";
    if (password.length < 6)
      return "Password must be at least 6 characters long";
    if (!confirmPassword.trim()) return "Please confirm your password";
    if (password !== confirmPassword) return "Passwords do not match";

    return registerMutation.error instanceof Error
      ? registerMutation.error.message
      : "Registration failed. Please try again.";
  };

  return (
    <LoginLayout>
      <div className="w-screen h-screen justify-center items-center flex">
        <div className="w-2/3 max-w-md">
          <h1 className="w-full text-center text-4xl mb-12">ZKGenomics</h1>
          <div className="flex flex-col">
            <form onSubmit={handleSubmit} className="flex flex-col">
              <h2 className="text-2xl mb-6">Create Account</h2>

              {registerMutation.isError && (
                <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
                  {getErrorMessage()}
                </div>
              )}

              <div className="flex flex-col space-y-4">
                <input
                  id="name"
                  type="text"
                  name="name"
                  placeholder="Full Name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    clearError();
                  }}
                  className="outline p-2 rounded border border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  required
                  disabled={registerMutation.isPending}
                />
                <input
                  id="email"
                  type="email"
                  name="email"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearError();
                  }}
                  className="outline p-2 rounded border border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  required
                  disabled={registerMutation.isPending}
                />

                <input
                  id="password"
                  type="password"
                  name="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearError();
                  }}
                  className="outline p-2 rounded border border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  required
                  disabled={registerMutation.isPending}
                />
                <input
                  id="confirmPassword"
                  type="password"
                  name="confirmPassword"
                  placeholder="Confirm Password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    clearError();
                  }}
                  className="outline p-2 rounded border border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  required
                  disabled={registerMutation.isPending}
                />
              </div>

              <p className="w-full text-center mt-4 text-sm">
                Already have an account?
                <Link
                  to="/"
                  className="text-blue-600 hover:text-blue-800 hover:underline ml-1"
                >
                  Sign in here
                </Link>
              </p>

              <div className="w-full flex items-center justify-center mt-6">
                <button
                  type="submit"
                  disabled={registerMutation.isPending}
                  className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                >
                  {registerMutation.isPending ? (
                    <span className="flex items-center">
                      <svg
                        className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      Creating account...
                    </span>
                  ) : (
                    "Create Account"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </LoginLayout>
  );
};
