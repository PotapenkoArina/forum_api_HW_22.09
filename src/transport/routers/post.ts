import { Router } from "express";
import { ROUTES } from "../../shared/constants/routes.js";
import type { PostHandlers } from "../handlers/post.js";
export function createPostRouter(handlers: PostHandlers) {
	const router = Router();
	router.get(ROUTES.ROOT, handlers.getPosts);
	router.get(ROUTES.ID, handlers.getPostById);
	router.post(ROUTES.ROOT, handlers.createPost);

	return router;
}
