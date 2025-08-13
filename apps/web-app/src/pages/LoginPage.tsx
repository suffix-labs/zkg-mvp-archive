import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { LoginLayout } from "../components/LoginLayout";
import { useFormValidation, validationRules } from "../utils/validation";

interface LoginFormData extends Record<string, unknown> {
  email: string;
  password: string;
}

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { loginMutation, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const validation = useFormValidation<LoginFormData>({
    schema: {
      email: [validationRules.required("Email"), validationRules.email()],
      password: [validationRules.required("Password")],
    },
  });

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate("/dashboard");
    }
  }, [isAuthenticated, navigate]);

  const clearError = () => {
    loginMutation.reset();
    validation.clearErrors();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const formData = { email: email.trim(), password: password.trim() };
    const validationResult = validation.validate(formData);

    if (!validationResult.isValid) {
      return;
    }

    loginMutation.mutate(formData);
  };

  const getErrorMessage = (): string | null => {
    // Show validation errors first
    if (validation.firstError) {
      return validation.firstError;
    }

    // Then show API errors
    if (loginMutation.isError) {
      return loginMutation.error instanceof Error
        ? loginMutation.error.message
        : "Login failed. Please try again.";
    }

    return null;
  };

  const hasError =
    Object.keys(validation.errors).length > 0 || loginMutation.isError;

  return (
    <LoginLayout>
      <div className="w-screen h-screen justify-center items-center flex">
        <div className="w-2/3 max-w-md">
          <h1 className="w-full text-center text-4xl mb-12">ZKGenomics</h1>
          <div className="flex flex-col">
            <form onSubmit={handleSubmit} className="flex flex-col">
              <h2 className="text-2xl mb-6">Login</h2>

              {hasError && (
                <div
                  id="login-error"
                  className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded"
                  role="alert"
                  aria-live="polite"
                >
                  {getErrorMessage()}
                </div>
              )}

              <div className="flex flex-col space-y-4">
                <div>
                  <label
                    htmlFor="email"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Email Address
                  </label>
                  <input
                    id="email"
                    type="email"
                    name="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearError();
                    }}
                    className="w-full p-2 rounded border border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    required
                    disabled={loginMutation.isPending}
                    aria-describedby={hasError ? "login-error" : undefined}
                    aria-invalid={hasError}
                  />
                </div>
                <div>
                  <label
                    htmlFor="password"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Password
                  </label>
                  <input
                    id="password"
                    type="password"
                    name="password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearError();
                    }}
                    className="w-full p-2 rounded border border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    required
                    disabled={loginMutation.isPending}
                    aria-describedby={hasError ? "login-error" : undefined}
                    aria-invalid={hasError}
                  />
                </div>
              </div>

              <div className="w-full flex justify-between mt-2 text-sm">
                <p>
                  Don't have an account?
                  <Link
                    to="/register"
                    className="text-blue-600 hover:text-blue-800 hover:underline ml-1"
                  >
                    Sign up here
                  </Link>
                </p>
                <p className="hover:underline">
                  <a
                    href="/forgot-password"
                    className="text-blue-600 hover:text-blue-800"
                  >
                    forgot password?
                  </a>
                </p>
              </div>

              <div className="w-full flex items-center justify-center mt-6">
                <button
                  type="submit"
                  disabled={loginMutation.isPending}
                  className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                >
                  {loginMutation.isPending ? (
                    <span className="flex items-center">
                      <svg
                        className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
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
                      <span aria-live="polite">Logging in...</span>
                    </span>
                  ) : (
                    "Login"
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
