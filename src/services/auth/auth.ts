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
				throw new Error("EMAIL_ALREADY_EXISTS");
			}

			const passwordHash = await passwords.hash(input.password);
			const user = await users.createUser({ email, passwordHash });
			return { id: user.id, email: user.email };
		},

		async login(input) {
			const email = input.email.trim().toLowerCase();
			const user = await users.getByEmail(email);
			if (!user) {
				throw new Error("USER_NOT_FOUND");
			}
			if (!(await passwords.verify(user.passwordHash, input.password))) {
				throw new Error("INVALID_PASSWORD");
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
				throw new Error("INVALID_REFRESH_TOKEN");
			}

			const user = await users.getById(userId);
			if (!user) {
				throw new Error("INVALID_REFRESH_TOKEN");
			}

			const newRefreshToken = tokens.signRefreshToken(userId);
			const accessToken = tokens.signAccessToken(userId);
			const rotated = await sessions.rotate(
				oldHash,
				tokens.hashRefreshToken(newRefreshToken),
				new Date(Date.now() + refreshTtlMs),
			);
			if (!rotated) {
				throw new Error("INVALID_REFRESH_TOKEN");
			}

			return {
				accessToken,
				refreshToken: newRefreshToken,
			};
		},

		async me(userId) {
			const user = await users.getById(userId);
			if (!user) {
				throw new Error("UNAUTHORIZED");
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
