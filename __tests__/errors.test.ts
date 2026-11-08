import { describe, it, expect } from "vitest";
import { AppError, formatErrorResponse } from "@/lib/errors";

describe("Standardized Error Framework", () => {
  it("creates custom AppError with status code and serialization", () => {
    const err = new AppError("UNAUTHORIZED", "User must log in", 401, { requiredRole: "admin" });
    expect(err.code).toBe("UNAUTHORIZED");
    expect(err.statusCode).toBe(401);
    expect(err.message).toBe("User must log in");

    const json = err.toJSON();
    expect(json.success).toBe(false);
    expect(json.code).toBe("UNAUTHORIZED");
    expect(json.message).toBe("User must log in");
    expect(json.details).toEqual({ requiredRole: "admin" });
  });

  it("formats generic JavaScript Error safely", () => {
    const genericErr = new Error("Something broke internally");
    const formatted = formatErrorResponse(genericErr);

    expect(formatted.success).toBe(false);
    expect(formatted.code).toBe("INTERNAL_ERROR");
    expect(formatted.message).toBe("Something broke internally");
  });

  it("formats AppError instances seamlessly", () => {
    const appErr = new AppError("VALIDATION_ERROR", "Invalid team name", 400);
    const formatted = formatErrorResponse(appErr);

    expect(formatted.success).toBe(false);
    expect(formatted.code).toBe("VALIDATION_ERROR");
    expect(formatted.message).toBe("Invalid team name");
  });
});

