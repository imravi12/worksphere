
import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";

const accessSecret = process.env.JWT_ACCESS_SECRET;
const refreshSecret = process.env.JWT_REFRESH_SECRET;

if (!accessSecret || !refreshSecret) {
  throw new Error("JWT secrets are missing from environment variables");
}

const verifyToken = (
  token: string,
  secret: string,
  tokenType: "access" | "refresh"
): jwt.JwtPayload => {
  const decoded = jwt.verify(token, secret, {
    algorithms: ["HS256"],
  });

  if (
    typeof decoded === "string" ||
    typeof decoded.userId !== "string" ||
    !decoded.userId.trim()
  ) {
    throw new Error(`Invalid ${tokenType} token`);
  }

  return decoded;
};

export const generateAccessToken = (userId: string): string => {
  return jwt.sign({ userId }, accessSecret, {
    expiresIn: "15m",
    algorithm: "HS256",
  });
};

export const generateRefreshToken = (userId: string): string => {
  return jwt.sign(
    { userId, jti: randomUUID() },
    refreshSecret,
    {
      expiresIn: "7d",
      algorithm: "HS256",
    }
  );
};

export const verifyAccessToken = (token: string): jwt.JwtPayload => {
  return verifyToken(token, accessSecret, "access");
};

export const verifyRefreshToken = (token: string): jwt.JwtPayload => {
  return verifyToken(token, refreshSecret, "refresh");
};
