import { describe, expect, it, vi } from "vitest";
import ApiError from "../src/utils/ApiError";
import { loginSchema, registerSchema } from "../src/utils/authValidation";
import csrfMiddleware from "../src/middleware/csrfMiddleware";

describe("WorkSphere backend utilities & middleware", () => {
  it("constructs ApiError with operational defaults and Error prototype", () => {
    const err = new ApiError(404, "Workspace not found");
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.statusCode).toBe(404);
    expect(err.message).toBe("Workspace not found");
    expect(err.isOperational).toBe(true);
  });

  it("normalizes email and validates registerSchema", () => {
    const parsed = registerSchema.parse({
      name: "  Ravi Kumar  ",
      email: "  RAVI@Example.COM ",
      password: "Password@123",
    });

    expect(parsed.name).toBe("Ravi Kumar");
    expect(parsed.email).toBe("ravi@example.com");

    const invalid = registerSchema.safeParse({
      name: "R",
      email: "not-an-email",
      password: "123",
    });
    expect(invalid.success).toBe(false);
  });

  it("validates loginSchema required fields", () => {
    const valid = loginSchema.safeParse({
      email: "User@Test.com ",
      password: "secret",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.email).toBe("user@test.com");
    }

    const emptyPass = loginSchema.safeParse({
      email: "user@test.com",
      password: "",
    });
    expect(emptyPass.success).toBe(false);
  });

  it("enforces origin checks in csrfMiddleware", () => {
    const nextGet = vi.fn();
    csrfMiddleware(
      { method: "GET", get: () => undefined } as never,
      {} as never,
      nextGet
    );
    expect(nextGet).toHaveBeenCalledWith();

    const nextValidPost = vi.fn();
    csrfMiddleware(
      { method: "POST", get: (h: string) => (h === "origin" ? "http://localhost:5173" : undefined) } as never,
      {} as never,
      nextValidPost
    );
    expect(nextValidPost).toHaveBeenCalledWith();

    const nextBadPost = vi.fn();
    csrfMiddleware(
      { method: "POST", get: () => "https://evil.example" } as never,
      {} as never,
      nextBadPost
    );
    const passedError = nextBadPost.mock.calls[0]?.[0];
    expect(passedError).toBeInstanceOf(ApiError);
    expect(passedError.statusCode).toBe(403);
  });
});
