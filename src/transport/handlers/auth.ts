import type { Request, Response } from "express";
import type { Config } from "../../config.js";
import type { AuthService } from "../../services/auth/auth.types.js";
import {
	clearAuthCookies,
	readRefreshToken,
	setAuthCookies,
} from "../cookies/auth-cookies.js";
import type { AuthCredentialRequest } from "../dto/auth/requests.js";

export interface AuthHandlers {
	register(req: Request, res: Response): Promise<Response>;
	login(req: Request, res: Response): Promise<Response>;
	refresh(req: Request, res: Response): Promise<Response>;
	me(req: Request, res: Response): Promise<Response>;
	logout(req: Request, res: Response): Promise<Response>;
}

function isObject(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readCredentials(body: unknown): AuthCredentialRequest | undefined {
	if (
		!isObject(body) ||
		Object.keys(body).some((key) => key !== "email" && key !== "password") ||
		typeof body.email !== "string" ||
		!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim()) ||
		typeof body.password !== "string" ||
		body.password.length < 6
	) {
		return undefined;
	}

	return { email: body.email, password: body.password };
}

export function createAuthHandler(
	service: AuthService,
	config: Config,
): AuthHandlers {
	return {
		async register(req, res) {
			const credentials = readCredentials(req.body);
			if (!credentials) {
				return res.status(422).json({ message: "Invalid email or password" });
			}

			try {
				const user = await service.register(credentials);
				return res.status(201).json(user);
			} catch (error) {
				if (
					error instanceof Error &&
					error.message === "EMAIL_ALREADY_EXISTS"
				) {
					return res.status(409).json({ message: "Email already exists" });
				}
				console.error(error);
				return res.status(500).json({ message: "Server error" });
			}
		},

		async login(req, res) {
			const credentials = readCredentials(req.body);
			if (!credentials) {
				return res.status(422).json({ message: "Invalid email or password" });
			}

			try {
				const result = await service.login(credentials);
				setAuthCookies(res, result, config);
				return res.status(200).json({ user: result.user });
			} catch (error) {
				if (error instanceof Error && error.message === "USER_NOT_FOUND") {
					return res.status(404).json({ message: "User not found" });
				}
				if (error instanceof Error && error.message === "INVALID_PASSWORD") {
					return res.status(401).json({ message: "Invalid email or password" });
				}
				console.error(error);
				return res.status(500).json({ message: "Server error" });
			}
		},

		async refresh(req, res) {
			const refreshToken = readRefreshToken(req);
			if (!refreshToken) {
				return res.status(401).json({ message: "Unauthorized" });
			}
			try {
				const tokens = await service.refresh(refreshToken);
				setAuthCookies(res, tokens, config);
				return res.status(200).json({ message: "Tokens updated" });
			} catch (error) {
				if (
					error instanceof Error &&
					error.message === "INVALID_REFRESH_TOKEN"
				) {
					return res.status(401).json({ message: "Unauthorized" });
				}
				console.error(error);
				return res.status(500).json({ message: "Server error" });
			}
		},

		async me(_req, res) {
			try {
				const userId: number = res.locals.userId;
				const user = await service.me(userId);
				return res.status(200).json(user);
			} catch (error) {
				if (error instanceof Error && error.message === "UNAUTHORIZED") {
					return res.status(401).json({ message: "Unauthorized" });
				}
				console.error(error);
				return res.status(500).json({ message: "Server error" });
			}
		},

		async logout(req, res) {
			try {
				await service.logout(readRefreshToken(req));
				clearAuthCookies(res, config);
				return res.status(200).json({ message: "Logged out" });
			} catch (error) {
				console.error(error);
				return res.status(500).json({ message: "Server error" });
			}
		},
	};
}
