/**
 * Standardized Application Error & Logging Utility
 * Ensures consistent structured error handling and sanitization across API routes and Server Actions.
 */

export type AppErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION_ERROR"
  | "RATE_LIMITED"
  | "DATABASE_ERROR"
  | "EXTERNAL_SERVICE_ERROR"
  | "INTERNAL_ERROR";

export interface StandardAppError {
  success: false;
  code: AppErrorCode;
  message: string;
  details?: Record<string, unknown> | null;
}

export class AppError extends Error {
  public readonly code: AppErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;

  constructor(
    code: AppErrorCode,
    message: string,
    statusCode = 400,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
  }

  toJSON(): StandardAppError {
    return {
      success: false,
      code: this.code,
      message: this.message,
      details: this.details || null,
    };
  }
}

export function formatErrorResponse(error: unknown): StandardAppError {
  if (error instanceof AppError) {
    return error.toJSON();
  }

  if (error instanceof Error) {
    // Sanitize database or internal messages in production
    const isProd = process.env.NODE_ENV === "production";
    return {
      success: false,
      code: "INTERNAL_ERROR",
      message: isProd ? "An unexpected error occurred. Please try again." : error.message,
      details: isProd ? null : { stack: error.stack },
    };
  }

  return {
    success: false,
    code: "INTERNAL_ERROR",
    message: "An unknown error occurred.",
    details: null,
  };
}

/**
 * Standardized logger that prevents accidental credential leakage in logs
 */
export const logger = {
  info: (message: string, context?: Record<string, unknown>) => {
    console.log(`[INFO] ${new Date().toISOString()} - ${message}`, context ? sanitizeLogContext(context) : "");
  },
  warn: (message: string, context?: Record<string, unknown>) => {
    console.warn(`[WARN] ${new Date().toISOString()} - ${message}`, context ? sanitizeLogContext(context) : "");
  },
  error: (message: string, error?: unknown, context?: Record<string, unknown>) => {
    console.error(
      `[ERROR] ${new Date().toISOString()} - ${message}`,
      error instanceof Error ? error.message : error,
      context ? sanitizeLogContext(context) : ""
    );
  },
};

function sanitizeLogContext(obj: Record<string, unknown>): Record<string, unknown> {
  const SENSITIVE_KEYS = ["password", "secret", "token", "key", "authorization", "cookie"];
  const sanitized: Record<string, unknown> = {};

  for (const [k, v] of Object.entries(obj)) {
    if (SENSITIVE_KEYS.some((s) => k.toLowerCase().includes(s))) {
      sanitized[k] = "[REDACTED]";
    } else if (typeof v === "object" && v !== null && !Array.isArray(v)) {
      sanitized[k] = sanitizeLogContext(v as Record<string, unknown>);
    } else {
      sanitized[k] = v;
    }
  }

  return sanitized;
}

