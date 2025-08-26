import React, { type ReactNode } from "react";
import { useToast } from "../hooks/useToast";
import { ToastContainer } from "../components/Toast";
import { ToastContext } from "./ToastContext";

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
