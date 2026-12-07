import {
	ConflictError,
	NotFoundError,
	UnauthorizedError,
} from "../../shared/error.js";
import type { AuthService, AuthServiceDeps } from "./auth.types.js";

export function createAuthService({
	users,
	sessions,
	passwords,
	tokens,
	refreshTtlMs,
}: AuthServiceDeps): AuthService {
	return {
		async register(input) {
			const email = input.email.trim().toLowerCase();
			const existingUser = await users.getByEmail(email);
			if (existingUser) {
				throw new ConflictError("Email");
			}

			const passwordHash = await passwords.hash(input.password);
			const user = await users.createUser({ email, passwordHash });
			return { id: user.id, email: user.email };
		},

		async login(input) {
			const email = input.email.trim().toLowerCase();
			const user = await users.getByEmail(email);
			if (!user) {
				throw new NotFoundError("User");
			}
			if (!(await passwords.verify(user.passwordHash, input.password))) {
				throw new UnauthorizedError("Invalid email or password");
			}

			const accessToken = tokens.signAccessToken(user.id);
			const refreshToken = tokens.signRefreshToken(user.id);
			await sessions.create({
				userId: user.id,
				tokenHash: tokens.hashRefreshToken(refreshToken),
				expiresAt: new Date(Date.now() + refreshTtlMs),
			});

			return {
				user: { id: user.id, email: user.email },
				accessToken,
				refreshToken,
			};
		},

		async refresh(refreshToken) {
			const userId = tokens.verifyRefreshToken(refreshToken);
			const oldHash = tokens.hashRefreshToken(refreshToken);
			const session = await sessions.getByHash(oldHash);
			if (
				!session ||
				session.userId !== userId ||
				session.expiresAt <= new Date()
			) {
				throw new UnauthorizedError();
			}

			const user = await users.getById(userId);
			if (!user) {
				throw new UnauthorizedError();
			}

			const newRefreshToken = tokens.signRefreshToken(userId);
			const accessToken = tokens.signAccessToken(userId);
			const rotated = await sessions.rotate(
				oldHash,
				tokens.hashRefreshToken(newRefreshToken),
				new Date(Date.now() + refreshTtlMs),
			);
			if (!rotated) {
				throw new UnauthorizedError();
			}

			return {
				accessToken,
				refreshToken: newRefreshToken,
			};
		},

		async me(userId) {
			const user = await users.getById(userId);
			if (!user) {
				throw new UnauthorizedError();
			}
			return { id: user.id, email: user.email };
		},

		async logout(refreshToken) {
			if (refreshToken) {
				await sessions.deleteByHash(tokens.hashRefreshToken(refreshToken));
			}
		},
	};
}
