import "server-only";
import { PrismaClient } from "@prisma/client";
import { DEFAULT_TRANSACTION_OPTIONS, normalizeDatabaseUrl } from "./DatabaseConnection";

const runtime = globalThis as typeof globalThis & { careerDb?: PrismaClient };
const datasourceUrl = normalizeDatabaseUrl(process.env.DATABASE_URL);

export const db =
  runtime.careerDb ??
  new PrismaClient({
    ...(datasourceUrl ? { datasourceUrl } : {}),
    transactionOptions: DEFAULT_TRANSACTION_OPTIONS,
  });

runtime.careerDb = db;
