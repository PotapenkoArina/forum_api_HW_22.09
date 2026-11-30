import "dotenv/config";

function required(name: string): string {
	const value = process.env[name];
	if (!value) {
		throw new Error(`${name} is not defined`);
	}
	return value;
}

function positiveInt(name: string, fallback: number): number {
	const raw = process.env[name];
	if (raw === undefined || raw === "") {
		return fallback;
	}

	const value = Number(raw);
	if (!Number.isSafeInteger(value) || value <= 0) {
		throw new Error(`${name} must be a positive integer`);
	}
	return value;
}

function getPasswordPepper(): Buffer {
	const pepper = required("PASSWORD_PEPPER");
	if (!/^(?:[0-9a-fA-F]{2}){32,}$/.test(pepper)) {
		throw new Error(
			"PASSWORD_PEPPER must contain at least 32 bytes in hexadecimal",
		);
	}
	return Buffer.from(pepper, "hex");
}

function getJwtSecret(name: string): string {
	const secret = required(name);
	if (secret.length < 32) {
		throw new Error(`${name} must contain at least 32 characters`);
	}
	return secret;
}

export const config = {
	port: positiveInt("PORT", 8000),
	host: process.env.HOST ?? "localhost",
	frontendOrigin: process.env.FRONTEND_ORIGIN || undefined,
	nodeEnv: process.env.NODE_ENV ?? "development",
	databaseUrl: required("DATABASE_URL"),
	passwordPepper: getPasswordPepper(),
	jwt: {
		accessSecret: getJwtSecret("JWT_ACCESS_SECRET"),
		refreshSecret: getJwtSecret("JWT_REFRESH_SECRET"),
		accessTtlMs: positiveInt("TOKEN_ACCESS_TIME", 15 * 60 * 1000),
		refreshTtlMs: positiveInt("TOKEN_REFRESH_TIME", 7 * 24 * 60 * 60 * 1000),
	},
} as const;

export type Config = typeof config;
