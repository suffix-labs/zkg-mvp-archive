import { createContext } from "react";
import type { UseToastReturn } from "../hooks/useToast";

export const ToastContext = createContext<UseToastReturn | undefined>(
  undefined,
);
