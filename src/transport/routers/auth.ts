import type { RequestHandler } from "express";
import { Router } from "express";
import { ROUTES } from "../../shared/constants/routes.js";
import type { AuthHandlers } from "../handlers/auth.js";

export function createAuthRouter(
	handlers: AuthHandlers,
	requireAuth: RequestHandler,
) {
	const router = Router();
	router.post(ROUTES.REGISTER, handlers.register);
	router.post(ROUTES.LOGIN, handlers.login);
	router.post(ROUTES.REFRESH, handlers.refresh);
	router.post(ROUTES.LOGOUT, handlers.logout);
	router.get(ROUTES.ME, requireAuth, handlers.me);
	return router;
}
