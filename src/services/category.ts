import type { CategoryRepository } from "../domain/category/repository.js";
import { NotFoundError } from "../shared/error.js";
import type {
	CategoryService,
	CreateCategoryInput,
} from "./category/category.types.js";

export function createCategoryService(
	repository: CategoryRepository,
): CategoryService {
	return {
		getCategories() {
			return repository.getAll();
		},

		async getCategoryById(id: number) {
			const category = await repository.getById(id);
			if (!category) {
				throw new NotFoundError("Category");
			}
			return category;
		},

		async createCategory(input: CreateCategoryInput) {
			const name = input.name.trim();
			const duplicate = await repository.findByName(name);

			if (duplicate) {
				return null;
			}

			return repository.createCategory({ name });
		},
	};
}
