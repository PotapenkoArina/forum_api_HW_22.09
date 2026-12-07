import type { Request, Response } from "express";
import type { CategoryService } from "../../services/category/category.types.js";
import type { CreateCategoryRequest } from "../dto/category/requests.js";

export interface CategoryHandlers {
	getCategories(req: Request, res: Response): Promise<Response>;
	getCategoryById(req: Request, res: Response): Promise<Response>;
	createCategory(req: Request, res: Response): Promise<Response>;
}

function isObject(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parsePositiveInteger(value: string): number | undefined {
	if (!/^[1-9]\d*$/.test(value)) {
		return undefined;
	}

	const parsed = Number(value);
	return Number.isSafeInteger(parsed) ? parsed : undefined;
}

export function createCategoryHandler(
	service: CategoryService,
): CategoryHandlers {
	return {
		async getCategories(_req, res) {
			const categories = await service.getCategories();
			return res.status(200).json(categories);
		},

		async getCategoryById(req, res) {
			const param = req.params.id;
			const id =
				typeof param === "string" ? parsePositiveInteger(param) : undefined;
			if (id === undefined) {
				return res
					.status(400)
					.json({ message: "Id must be a positive integer" });
			}

			const category = await service.getCategoryById(id);
			return res.status(200).json(category);
		},

		async createCategory(req, res) {
			const body: unknown = req.body;
			if (!isObject(body) || Object.keys(body).some((key) => key !== "name")) {
				return res.status(422).json({ message: "Invalid category data" });
			}

			const name = body.name;
			if (typeof name !== "string" || !name.trim()) {
				return res.status(422).json({ message: "Invalid category data" });
			}

			const request: CreateCategoryRequest = { name };
			const category = await service.createCategory(request);
			if (!category) {
				return res.status(409).json({ message: "Category already exists" });
			}

			return res.status(201).json(category);
		},
	};
}
