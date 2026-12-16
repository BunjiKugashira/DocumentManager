// One-off script: applies prisma/migrations/**/migration.sql to the database
// and records the migration in `_prisma_migrations`. Used when the database
// is only reachable from inside the Docker network (no host port mapping).
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import pg from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
    console.error("DATABASE_URL is not set.");
    process.exit(1);
}

const migrationsRoot = process.argv[2] ?? "prisma/migrations";

function checksum(content) {
    return createHash("sha256").update(content, "utf8").digest("base64");
}

const client = new pg.Client({ connectionString });
await client.connect();

try {
    await client.query(`
        CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
            "id" SERIAL PRIMARY KEY,
            "checksum" TEXT NOT NULL,
            "finished_at" TIMESTAMPTZ,
            "logs" TEXT,
            "migration_name" TEXT NOT NULL UNIQUE,
            "rolled_back_at" TIMESTAMPTZ,
            "started_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
            "applied_steps_count" INTEGER NOT NULL DEFAULT 0,
            "applied_steps_detail" JSONB
        )
    `);

    const migrations = readdirSync(migrationsRoot, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort();

    const applied = await client.query(
        "SELECT migration_name FROM _prisma_migrations ORDER BY started_at",
    );
    const appliedNames = new Set(
        (applied.rows ?? []).map((row) => row.migration_name),
    );

    for (const name of migrations) {
        if (appliedNames.has(name)) {
            console.log(`Skipping already applied migration ${name}`);
            continue;
        }

        const sql = readFileSync(
            path.join(migrationsRoot, name, "migration.sql"),
            "utf8",
        );
        const checksumValue = checksum(sql);

        await client.query("BEGIN");
        try {
            await client.query(sql);
            const now = new Date().toISOString();
            await client.query(
                `INSERT INTO "_prisma_migrations" (
                    "migration_name", "finished_at", "applied_steps_count",
                    "checksum", "rolled_back_at", "logs"
                 ) VALUES ($1, $2, $3, $4, $5, $6)`,
                [name, now, 1, checksumValue, null, "applied"],
            );
            await client.query("COMMIT");
            console.log(`Applied migration ${name}`);
        } catch (error) {
            await client.query("ROLLBACK");
            console.error(`Failed to apply migration ${name}:`, error);
            process.exit(1);
        }
    }

    const tables = await client.query(
        `SELECT table_name FROM information_schema.tables
         WHERE table_schema = 'public' ORDER BY table_name`,
    );
    console.log(
        `Tables: ${(tables.rows ?? []).map((row) => row.table_name).join(", ")}`,
    );
} finally {
    await client.end();
}
