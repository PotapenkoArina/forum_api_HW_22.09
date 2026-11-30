import { createHash, randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import type { TokenService } from "../services/auth/auth.types.js";

export interface TokenServiceConfig {
	accessSecret: string;
	refreshSecret: string;
	accessTtlMs: number;
	refreshTtlMs: number;
}

export function createTokenService(config: TokenServiceConfig): TokenService {
	function sign(
		userId: number,
		type: "access" | "refresh",
		secret: string,
		ttlMs: number,
	): string {
		return jwt.sign({ type }, secret, {
			algorithm: "HS256",
			subject: String(userId),
			...(type === "refresh" ? { jwtid: randomUUID() } : {}),
			expiresIn: Math.floor(ttlMs / 1000),
		});
	}

	function verifyToken(
		token: string,
		secret: string,
		errorCode: string,
		expectedType: "access" | "refresh",
	): number {
		try {
			const payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
			if (
				typeof payload === "string" ||
				typeof payload.sub !== "string" ||
				payload.type !== expectedType ||
				(expectedType === "refresh" && typeof payload.jti !== "string")
			) {
				throw new Error();
			}

			const userId = Number(payload.sub);
			if (!Number.isSafeInteger(userId) || userId <= 0) {
				throw new Error();
			}
			return userId;
		} catch {
			throw new Error(errorCode);
		}
	}

	return {
		signAccessToken(userId) {
			return sign(userId, "access", config.accessSecret, config.accessTtlMs);
		},
		signRefreshToken(userId) {
			return sign(userId, "refresh", config.refreshSecret, config.refreshTtlMs);
		},
		verifyAccessToken(token) {
			return verifyToken(
				token,
				config.accessSecret,
				"INVALID_ACCESS_TOKEN",
				"access",
			);
		},
		verifyRefreshToken(token) {
			return verifyToken(
				token,
				config.refreshSecret,
				"INVALID_REFRESH_TOKEN",
				"refresh",
			);
		},
		hashRefreshToken(token) {
			return createHash("sha256").update(token).digest("hex");
		},
	};
}
