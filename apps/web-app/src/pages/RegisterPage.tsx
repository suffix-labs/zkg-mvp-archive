import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { LoginLayout } from "../components/LoginLayout";
import { useFormValidation, validationRules } from "../utils/validation";

interface RegisterFormData extends Record<string, unknown> {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export const RegisterPage: React.FC = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const { registerMutation, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const validation = useFormValidation<RegisterFormData>({
    schema: {
      name: [validationRules.required("Full name")],
      email: [validationRules.required("Email"), validationRules.email()],
      password: [
        validationRules.required("Password"),
        validationRules.minLength(6, "Password"),
      ],
      confirmPassword: [
        validationRules.required("Password confirmation"),
        validationRules.matches(password, "Passwords"),
      ],
    },
  });

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate("/dashboard");
    }
  }, [isAuthenticated, navigate]);

  const clearError = () => {
    registerMutation.reset();
    validation.clearErrors();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const formData = {
      name: name.trim(),
      email: email.trim(),
      password: password.trim(),
      confirmPassword: confirmPassword.trim(),
    };

    const validationResult = validation.validate(formData);

    if (!validationResult.isValid) {
      return;
    }

    registerMutation.mutate({
      name: formData.name,
      email: formData.email,
      password: formData.password,
    });
  };

  const getErrorMessage = (): string | null => {
    // Show validation errors first
    if (validation.firstError) {
      return validation.firstError;
    }

    // Then show API errors
    if (registerMutation.isError) {
      return registerMutation.error instanceof Error
        ? registerMutation.error.message
        : "Registration failed. Please try again.";
    }

    return null;
  };

  const hasError =
    Object.keys(validation.errors).length > 0 || registerMutation.isError;

  return (
    <LoginLayout>
      <div className="w-screen h-screen justify-center items-center flex">
        <div className="w-2/3 max-w-md">
          <h1 className="w-full text-center text-4xl mb-12">ZKGenomics</h1>
          <div className="flex flex-col">
            <form onSubmit={handleSubmit} className="flex flex-col">
              <h2 className="text-2xl mb-6">Create Account</h2>

              {hasError && (
                <div
                  id="register-error"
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
                    htmlFor="name"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Full Name
                  </label>
                  <input
                    id="name"
                    type="text"
                    name="name"
                    placeholder="Enter your full name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      clearError();
                    }}
                    className="w-full p-2 rounded border border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    required
                    disabled={registerMutation.isPending}
                    aria-describedby={hasError ? "register-error" : undefined}
                    aria-invalid={hasError}
                  />
                </div>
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
                    disabled={registerMutation.isPending}
                    aria-describedby={hasError ? "register-error" : undefined}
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
                    placeholder="Create a password (min. 6 characters)"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearError();
                    }}
                    className="w-full p-2 rounded border border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    required
                    minLength={6}
                    disabled={registerMutation.isPending}
                    aria-describedby={
                      registerMutation.isError
                        ? "register-error"
                        : "password-help"
                    }
                    aria-invalid={registerMutation.isError}
                  />
                  <p id="password-help" className="mt-1 text-xs text-gray-500">
                    Must be at least 6 characters long
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="confirmPassword"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="confirmPassword"
                    type="password"
                    name="confirmPassword"
                    placeholder="Confirm your password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      clearError();
                    }}
                    className="w-full p-2 rounded border border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    required
                    disabled={registerMutation.isPending}
                    aria-describedby={hasError ? "register-error" : undefined}
                    aria-invalid={hasError}
                  />
                </div>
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
                      <span aria-live="polite">Creating account...</span>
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
