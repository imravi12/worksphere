
import jwt, { SignOptions } from "jsonwebtoken";

const accessSecret = process.env.JWT_ACCESS_SECRET;
const refreshSecret = process.env.JWT_REFRESH_SECRET;

if (!accessSecret || !refreshSecret) {
  throw new Error("JWT secrets are missing from environment variables");
}

export const generateAccessToken = (userId: string): string => {
  return jwt.sign({ userId }, accessSecret, {
    expiresIn: "15m",
  });
};

export const generateRefreshToken = (userId: string): string => {
  return jwt.sign({ userId }, refreshSecret, {
    expiresIn: "7d",
  });
};

export const verifyRefreshToken = (token: string): jwt.JwtPayload => {
  const decoded = jwt.verify(token, refreshSecret);

  if (typeof decoded === "string" || !decoded.userId) {
    throw new Error("Invalid refresh token");
  }

  return decoded;
};

export const verifyAccessToken = (token: string): jwt.JwtPayload => {
  const decoded = jwt.verify(token, accessSecret);

  if (typeof decoded === "string" || !decoded.userId) {
    throw new Error("Invalid access token");
  }

  return decoded;
};
