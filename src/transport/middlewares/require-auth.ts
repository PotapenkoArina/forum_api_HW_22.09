import type { RequestHandler } from "express";
import type { TokenService } from "../../services/auth/auth.types.js";
import { UnauthorizedError } from "../../shared/error.js";
import { readAccessToken } from "../cookies/auth-cookies.js";

export function createRequireAuth(tokens: TokenService): RequestHandler {
	return (req, res, next) => {
		const token = readAccessToken(req);
		if (!token) {
			next(new UnauthorizedError());
			return;
		}

		try {
			res.locals.userId = tokens.verifyAccessToken(token);
			next();
		} catch {
			next(new UnauthorizedError());
		}
	};
}
