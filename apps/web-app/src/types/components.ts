import type { ReactNode } from "react";
import type { GenomicQuery } from "./genomic";

export interface QueryDetailsModalProps {
  query: GenomicQuery;
  isOpen: boolean;
  onClose: () => void;
}

export interface AuthProviderProps {
  children: ReactNode;
}

export interface AppLayoutProps {
  children: ReactNode;
}

export interface ErrorBoundaryProps {
  children: ReactNode;
}

export interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

export interface ProtectedRouteProps {
  children: ReactNode;
}

export interface LoginLayoutProps {
  children: ReactNode;
}
