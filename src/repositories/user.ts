import type { UserRepository } from "../domain/user/repository.js";
import type { Database } from "../prisma/db.js";
import { ConflictError } from "../shared/error.js";

export function createUserRepository(database: Database): UserRepository {
	return {
		async getById(id) {
			const user = await database.orm.public.User.first({ id });
			return user ?? undefined;
		},

		async getByEmail(email) {
			const user = await database.orm.public.User.where({ email }).first();
			return user ?? undefined;
		},

		async createUser(data) {
			try {
				return await database.orm.public.User.create(data);
			} catch (error) {
				if (
					error instanceof Error &&
					"sqlState" in error &&
					error.sqlState === "23505"
				) {
					throw new ConflictError("Email");
				}
				throw error;
			}
		},
	};
}
