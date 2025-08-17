import { useState, useCallback } from "react";

export interface ValidationRule {
  test: (value: string) => boolean;
  message: string;
}

export type ValidationSchema<T extends Record<string, unknown>> = {
  [K in keyof T]: ValidationRule[];
};

export interface ValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
  firstError?: string;
}

export const validationRules = {
  required: (fieldName: string): ValidationRule => ({
    test: (value: string) => value.trim().length > 0,
    message: `${fieldName} is required`,
  }),

  email: (): ValidationRule => ({
    test: (value: string) => {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return emailRegex.test(value.trim());
    },
    message: "Please enter a valid email address",
  }),

  minLength: (min: number, fieldName: string): ValidationRule => ({
    test: (value: string) => value.trim().length >= min,
    message: `${fieldName} must be at least ${min} characters long`,
  }),

  maxLength: (max: number, fieldName: string): ValidationRule => ({
    test: (value: string) => value.trim().length <= max,
    message: `${fieldName} must be no more than ${max} characters long`,
  }),

  matches: (otherValue: string, fieldName: string): ValidationRule => ({
    test: (value: string) => value === otherValue,
    message: `${fieldName} do not match`,
  }),

  pattern: (regex: RegExp, message: string): ValidationRule => ({
    test: (value: string) => regex.test(value),
    message,
  }),

  custom: (
    test: (value: string) => boolean,
    message: string,
  ): ValidationRule => ({
    test,
    message,
  }),
};

export function validateField(
  value: string,
  rules: ValidationRule[],
): string | null {
  for (const rule of rules) {
    if (!rule.test(value)) {
      return rule.message;
    }
  }
  return null;
}

export function validateForm<T extends Record<string, unknown>>(
  data: T,
  schema: ValidationSchema<T>,
): ValidationResult {
  const errors: Record<string, string> = {};
  let firstError: string | undefined;

  for (const field in schema) {
    if (schema[field]) {
      const error = validateField(String(data[field]), schema[field]);
      if (error) {
        errors[field] = error;
        if (!firstError) {
          firstError = error;
        }
      }
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    firstError,
  };
}

export interface UseFormValidationOptions<T extends Record<string, unknown>> {
  schema: ValidationSchema<T>;
  validateOnChange?: boolean;
  validateOnBlur?: boolean;
}

export interface UseFormValidationReturn<T extends Record<string, unknown>> {
  errors: Record<string, string>;
  isValid: boolean;
  firstError?: string;
  validate: (data: T) => ValidationResult;
  validateField: (field: keyof T, value: T[keyof T]) => void;
  clearErrors: () => void;
  clearFieldError: (field: keyof T) => void;
}

export function useFormValidation<T extends Record<string, unknown>>(
  options: UseFormValidationOptions<T>,
): UseFormValidationReturn<T> {
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = useCallback(
    (data: T): ValidationResult => {
      const result = validateForm(data, options.schema);
      setErrors(result.errors);
      return result;
    },
    [options.schema],
  );

  const validateFieldFn = useCallback(
    (field: keyof T, value: T[keyof T]) => {
      const fieldRules = options.schema[field];
      if (fieldRules) {
        const error = validateField(String(value), fieldRules);
        setErrors((prev) => ({
          ...prev,
          [field]: error || "",
        }));
      }
    },
    [options.schema],
  );

  const clearErrors = useCallback(() => {
    setErrors({});
  }, []);

  const clearFieldError = useCallback((field: keyof T) => {
    setErrors((prev) => {
      const newErrors = { ...prev };
      delete newErrors[field as string];
      return newErrors;
    });
  }, []);

  const firstError = Object.values(errors).find(
    (error) => error && error.trim() !== "",
  );

  return {
    errors,
    isValid: Object.keys(errors).length === 0,
    firstError,
    validate,
    validateField: validateFieldFn,
    clearErrors,
    clearFieldError,
  };
}
