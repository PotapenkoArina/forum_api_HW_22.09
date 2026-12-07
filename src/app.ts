import cors from "cors";
import express from "express";
import type { Config } from "./config.js";
import { createContainer } from "./container.js";
import { ROUTES } from "./shared/constants/routes.js";
import { errorHandler } from "./transport/middlewares/error-handler.js";

function getFrontendOrigins(value: string | undefined): string[] {
	if (!value) {
		return [];
	}

	let url: URL;
	try {
		url = new URL(value.trim());
	} catch {
		throw new Error("FRONTEND_ORIGIN must be a valid URL origin");
	}

	if (
		!["http:", "https:"].includes(url.protocol) ||
		url.pathname !== "/" ||
		url.search ||
		url.hash
	) {
		throw new Error("FRONTEND_ORIGIN must contain only the frontend origin");
	}

	const origins = [url.origin];
	if (url.hostname === "localhost" || url.hostname === "127.0.0.1") {
		url.hostname = url.hostname === "localhost" ? "127.0.0.1" : "localhost";
		origins.push(url.origin);
	}
	return origins;
}

function isLocalFrontendOrigin(origin: string): boolean {
	try {
		const url = new URL(origin);
		return (
			url.protocol === "http:" &&
			url.origin === origin &&
			["localhost", "127.0.0.1"].includes(url.hostname)
		);
	} catch {
		return false;
	}
}

export function createApp(config: Config) {
	const { routers } = createContainer(config);
	const app = express();
	const allowedOrigins = getFrontendOrigins(config.frontendOrigin);

	app.use(
		cors({
			origin(origin, callback) {
				const isAllowed =
					!origin ||
					allowedOrigins.includes(origin) ||
					(config.nodeEnv !== "production" && isLocalFrontendOrigin(origin));
				callback(null, isAllowed);
			},
			credentials: true,
		}),
	);
	app.use(express.json());
	app.use(ROUTES.POSTS, routers.post);
	app.use(ROUTES.CATEGORIES, routers.category);
	app.use(ROUTES.AUTH, routers.auth);
	app.use(errorHandler);

	return app;
}
