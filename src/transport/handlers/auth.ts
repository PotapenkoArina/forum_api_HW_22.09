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

			const user = await service.register(credentials);
			return res.status(201).json(user);
		},

		async login(req, res) {
			const credentials = readCredentials(req.body);
			if (!credentials) {
				return res.status(422).json({ message: "Invalid email or password" });
			}

			const result = await service.login(credentials);
			setAuthCookies(res, result, config);
			return res.status(200).json({ user: result.user });
		},

		async refresh(req, res) {
			const refreshToken = readRefreshToken(req);
			if (!refreshToken) {
				return res.status(401).json({ message: "Unauthorized" });
			}
			const tokens = await service.refresh(refreshToken);
			setAuthCookies(res, tokens, config);
			return res.status(200).json({ message: "Tokens updated" });
		},

		async me(_req, res) {
			const userId: number = res.locals.userId;
			const user = await service.me(userId);
			return res.status(200).json(user);
		},

		async logout(req, res) {
			await service.logout(readRefreshToken(req));
			clearAuthCookies(res, config);
			return res.status(200).json({ message: "Logged out" });
		},
	};
}
