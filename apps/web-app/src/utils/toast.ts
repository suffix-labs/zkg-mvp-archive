import { useContext } from "react";
import type { UseToastReturn } from "../hooks/useToast";
import { ToastContext } from "../context/ToastContext";

export const useToastContext = (): UseToastReturn => {
  const context = useContext(ToastContext);
  if (context === undefined) {
    throw new Error("useToastContext must be used within a ToastProvider");
  }
  return context;
};
