const databaseUrl = process.env.DATABASE_URL;
const directUrl = process.env.DIRECT_URL;

if (databaseUrl?.startsWith("file:")) {
  throw new Error("Cấu hình SQLite cũ. Hãy đặt DATABASE_URL và DIRECT_URL cho PostgreSQL trong .env rồi chạy lại npm run db:setup.");
}

if (!databaseUrl?.startsWith("postgresql://")) {
  throw new Error("DATABASE_URL phải là connection string PostgreSQL.");
}

if (!directUrl?.startsWith("postgresql://")) {
  throw new Error("DIRECT_URL phải là connection string PostgreSQL trực tiếp.");
}

await import("./StartLocalPostgres.mjs");
