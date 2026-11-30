import { ROUTES } from "./routes.js";

export const AUTH_COOKIE = {
	ACCESS: "accessToken",
	REFRESH: "refreshToken",
} as const;

export const ACCESS_COOKIE_PATH = ROUTES.ROOT;
export const REFRESH_COOKIE_PATH = ROUTES.AUTH;
