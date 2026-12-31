import { beforeAll, describe, expect, it } from "vitest";

type TokenModule = typeof import("../src/utils/token");

describe("WorkSphere JWT token utilities", () => {
  let tokenUtils: TokenModule;

  beforeAll(async () => {
    process.env.JWT_ACCESS_SECRET = "test-access-secret-value-123456";
    process.env.JWT_REFRESH_SECRET = "test-refresh-secret-value-654321";
    tokenUtils = await import("../src/utils/token");
  });

  it("signs and verifies access tokens with the expected userId", () => {
    const token = tokenUtils.generateAccessToken("user-101");
    const decoded = tokenUtils.verifyAccessToken(token);
    expect(decoded.userId).toBe("user-101");
  });

  it("signs unique refresh tokens containing jti and userId", () => {
    const first = tokenUtils.generateRefreshToken("user-202");
    const second = tokenUtils.generateRefreshToken("user-202");

    expect(first).not.toBe(second);

    const decoded = tokenUtils.verifyRefreshToken(first);
    expect(decoded.userId).toBe("user-202");
    expect(typeof decoded.jti).toBe("string");
    expect(decoded.jti.length).toBeGreaterThan(10);
  });

  it("rejects cross-signed and tampered tokens", () => {
    const access = tokenUtils.generateAccessToken("user-303");
    const refresh = tokenUtils.generateRefreshToken("user-303");

    expect(() => tokenUtils.verifyRefreshToken(access)).toThrow();
    expect(() => tokenUtils.verifyAccessToken(refresh)).toThrow();
    expect(() => tokenUtils.verifyAccessToken(`${access}tamper`)).toThrow();
  });
});
