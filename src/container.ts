import type { Config } from "./config.js";
import { createTokenService } from "./lib/jwt.js";
import { createPasswordHasher } from "./lib/password.js";
import { createDb } from "./prisma/db.js";
import { createCategoryRepository } from "./repositories/category.js";
import { createPostRepository } from "./repositories/post.js";
import { createRefreshSessionRepository } from "./repositories/refresh-session.js";
import { createUserRepository } from "./repositories/user.js";
import { createAuthService } from "./services/auth/auth.js";
import { createCategoryService } from "./services/category.js";
import { createPostService } from "./services/post.js";
import { createAuthHandler } from "./transport/handlers/auth.js";
import { createCategoryHandler } from "./transport/handlers/category.js";
import { createPostHandler } from "./transport/handlers/post.js";
import { createRequireAuth } from "./transport/middlewares/require-auth.js";
import { createAuthRouter } from "./transport/routers/auth.js";
import { createCategoryRouter } from "./transport/routers/category.js";
import { createPostRouter } from "./transport/routers/post.js";

export function createContainer(config: Config) {
	const database = createDb(config.databaseUrl);
	const categoryRepository = createCategoryRepository(database);
	const postRepository = createPostRepository(database);
	const userRepository = createUserRepository(database);
	const refreshSessionRepository = createRefreshSessionRepository(database);

	const categoryService = createCategoryService(categoryRepository);
	const postService = createPostService(
		postRepository,
		categoryRepository,
		userRepository,
	);
	const tokens = createTokenService(config.jwt);
	const authService = createAuthService({
		users: userRepository,
		sessions: refreshSessionRepository,
		passwords: createPasswordHasher(config.passwordPepper),
		tokens,
		refreshTtlMs: config.jwt.refreshTtlMs,
	});
	const requireAuth = createRequireAuth(tokens);

	return {
		routers: {
			post: createPostRouter(createPostHandler(postService)),
			category: createCategoryRouter(createCategoryHandler(categoryService)),
			auth: createAuthRouter(
				createAuthHandler(authService, config),
				requireAuth,
			),
		},
	};
}
