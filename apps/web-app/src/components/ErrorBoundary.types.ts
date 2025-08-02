import type { ReactNode, ComponentType } from "react";

export interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ComponentType<ErrorBoundaryState>;
}

export interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}
