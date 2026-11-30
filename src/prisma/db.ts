import { Temporal } from "@js-temporal/polyfill";
import postgres from "@prisma/orm-postgres/runtime";
import type { Contract } from "./contract.d";
import contractJson from "./contract.json" with { type: "json" };

if (!("Temporal" in globalThis)) {
	Object.defineProperty(globalThis, "Temporal", {
		value: Temporal,
		configurable: true,
		writable: true,
	});
}

export function createDb(databaseUrl: string) {
	return postgres<Contract>({
		contractJson,
		url: databaseUrl,
	});
}

export type Database = ReturnType<typeof createDb>;
