import type { RefreshSessionRepository } from "../../domain/refresh-session/repository.js";
import type { PublicUser } from "../../domain/user/entity.js";
import type { UserRepository } from "../../domain/user/repository.js";

export interface AuthTokens {
	accessToken: string;
	refreshToken: string;
}

export interface AuthInput {
	email: string;
	password: string;
}

export interface PasswordHasher {
	hash(password: string): Promise<string>;
	verify(hash: string, password: string): Promise<boolean>;
}

export interface TokenService {
	signAccessToken(userId: number): string;
	signRefreshToken(userId: number): string;
	verifyAccessToken(token: string): number;
	verifyRefreshToken(token: string): number;
	hashRefreshToken(token: string): string;
}

export interface AuthServiceDeps {
	users: UserRepository;
	sessions: RefreshSessionRepository;
	passwords: PasswordHasher;
	tokens: TokenService;
	refreshTtlMs: number;
}

export interface AuthService {
	register(input: AuthInput): Promise<PublicUser>;
	login(input: AuthInput): Promise<{ user: PublicUser } & AuthTokens>;
	refresh(refreshToken: string): Promise<AuthTokens>;
	me(userId: number): Promise<PublicUser>;
	logout(refreshToken?: string): Promise<void>;
}
