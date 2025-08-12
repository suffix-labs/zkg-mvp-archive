import React, { createContext, useContext, type ReactNode } from "react";
import { useToast, type UseToastReturn } from "../hooks/useToast";
import { ToastContainer } from "../components/Toast";

const ToastContext = createContext<UseToastReturn | undefined>(undefined);

interface ToastProviderProps {
  children: ReactNode;
  position?:
    | "top-right"
    | "top-left"
    | "bottom-right"
    | "bottom-left"
    | "top-center"
    | "bottom-center";
}

export const ToastProvider: React.FC<ToastProviderProps> = ({
  children,
  position = "top-right",
}) => {
  const toast = useToast();

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <ToastContainer
        toasts={toast.toasts}
        onDismiss={toast.dismissToast}
        position={position}
      />
    </ToastContext.Provider>
  );
};

export const useToastContext = (): UseToastReturn => {
  const context = useContext(ToastContext);
  if (context === undefined) {
    throw new Error("useToastContext must be used within a ToastProvider");
  }
  return context;
};
