import type { Request, Response } from "express";
import type { AuthTokens } from "../../services/auth/auth.types.js";
import {
	ACCESS_COOKIE_PATH,
	AUTH_COOKIE,
	REFRESH_COOKIE_PATH,
} from "../../shared/constants/auth.js";

interface AuthCookieConfig {
	nodeEnv: string;
	jwt: {
		accessTtlMs: number;
		refreshTtlMs: number;
	};
}

function cookieOptions(path: string, maxAge: number, config: AuthCookieConfig) {
	return {
		httpOnly: true,
		secure: config.nodeEnv === "production",
		sameSite: "lax" as const,
		maxAge,
		path,
	};
}

export function setAuthCookies(
	res: Response,
	tokens: AuthTokens,
	config: AuthCookieConfig,
): void {
	res.cookie(
		AUTH_COOKIE.ACCESS,
		tokens.accessToken,
		cookieOptions(ACCESS_COOKIE_PATH, config.jwt.accessTtlMs, config),
	);
	res.cookie(
		AUTH_COOKIE.REFRESH,
		tokens.refreshToken,
		cookieOptions(REFRESH_COOKIE_PATH, config.jwt.refreshTtlMs, config),
	);
}

function readCookie(req: Request, name: string): string | undefined {
	const header = req.headers.cookie;
	if (!header) {
		return undefined;
	}

	const cookie = header
		.split(";")
		.map((part) => part.trim())
		.find((part) => part.startsWith(`${name}=`));
	if (!cookie) {
		return undefined;
	}

	try {
		return decodeURIComponent(cookie.slice(name.length + 1));
	} catch {
		return undefined;
	}
}

export function readRefreshToken(req: Request): string | undefined {
	return readCookie(req, AUTH_COOKIE.REFRESH);
}

export function readAccessToken(req: Request): string | undefined {
	return readCookie(req, AUTH_COOKIE.ACCESS);
}

export function clearAuthCookies(
	res: Response,
	config: AuthCookieConfig,
): void {
	res.clearCookie(
		AUTH_COOKIE.ACCESS,
		cookieOptions(ACCESS_COOKIE_PATH, config.jwt.accessTtlMs, config),
	);
	res.clearCookie(
		AUTH_COOKIE.REFRESH,
		cookieOptions(REFRESH_COOKIE_PATH, config.jwt.refreshTtlMs, config),
	);
}
