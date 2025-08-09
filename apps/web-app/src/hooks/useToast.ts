import { useState, useCallback } from "react";
import type { Toast, ToastType } from "../components/Toast";

let toastId = 0;

export interface UseToastReturn {
  toasts: Toast[];
  addToast: (toast: Omit<Toast, "id">) => string;
  dismissToast: (id: string) => void;
  clearAllToasts: () => void;
  success: (
    title: string,
    message?: string,
    options?: Partial<Toast>,
  ) => string;
  error: (title: string, message?: string, options?: Partial<Toast>) => string;
  warning: (
    title: string,
    message?: string,
    options?: Partial<Toast>,
  ) => string;
  info: (title: string, message?: string, options?: Partial<Toast>) => string;
}

export const useToast = (): UseToastReturn => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((toast: Omit<Toast, "id">): string => {
    const id = `toast-${++toastId}`;
    const newToast: Toast = {
      ...toast,
      id,
      duration: toast.duration ?? 5000,
      dismissible: toast.dismissible ?? true,
    };

    setToasts((prev) => [...prev, newToast]);
    return id;
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const clearAllToasts = useCallback(() => {
    setToasts([]);
  }, []);

  const createToastHelper = useCallback(
    (type: ToastType) =>
      (title: string, message?: string, options?: Partial<Toast>) =>
        addToast({
          type,
          title,
          message,
          ...options,
        }),
    [addToast],
  );

  const success = createToastHelper("success");
  const error = createToastHelper("error");
  const warning = createToastHelper("warning");
  const info = createToastHelper("info");

  return {
    toasts,
    addToast,
    dismissToast,
    clearAllToasts,
    success,
    error,
    warning,
    info,
  };
};
