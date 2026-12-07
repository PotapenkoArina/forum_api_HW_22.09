import { Router } from "express";
import { ROUTES } from "../../shared/constants/routes.js";
import type { CategoryHandlers } from "../handlers/category.js";

export function createCategoryRouter(handlers: CategoryHandlers) {
	const router = Router();
	router.get(ROUTES.ROOT, handlers.getCategories);
	router.get(ROUTES.ID, handlers.getCategoryById);
	router.post(ROUTES.ROOT, handlers.createCategory);
	return router;
}
