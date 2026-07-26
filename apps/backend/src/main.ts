import { NestFactory } from "@nestjs/core";
import { ValidationPipe, Logger } from "@nestjs/common";
import { execFileSync } from "child_process";
import * as path from "path";
import * as fs from "fs";
import { AppModule } from "./app.module";
import { getDatabaseUrl } from "./database/database-path";
import { PrismaClient } from "@prisma/client";

const PORT = 47821;

const IS_PACKAGED = (process as any).pkg !== undefined;

async function runMigrations() {
    const databaseUrl = getDatabaseUrl();

    if (!IS_PACKAGED) {
        try {
            execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
                cwd: path.join(__dirname, '..'),
                env: {...process.env, DATABASE_URL: databaseUrl},
                stdio: 'inherit',
                shell: process.platform === 'win32',
            });
            Logger.log(`Миграции применены к ${databaseUrl}`, 'Bootstrap');
        } catch (err) {
            Logger.error(
                `Не удалось применить миграции БД: ${(err as Error).message}. `
            );
        }

        return;
    }

    await runMigrationsPackaged(databaseUrl);
}

async function runMigrationsPackaged(databaseUrl: string) {
    const client = new PrismaClient({datasources: {db: {url: databaseUrl}}});

    try {
        await client.$connect();
        await client.$executeRawUnsafe(
            `CREATE TABLE IF NOT EXISTS "_beat_manager_migrations" ("name" TEXT PRIMARY KEY, "appliedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
        );

        const migrationsDir = path.join(__dirname, 'prisma', 'migrations');
        if (!fs.existsSync(migrationsDir)) {
            Logger.warn(`Директория миграций не найдена: ${migrationsDir}`, 'Bootstrap');
            return;
        }

        const migrationFolders = fs
            .readdirSync(migrationsDir, {withFileTypes: true})
            .filter((entry) => entry.isDirectory())
            .map((entry) => entry.name)
            .sort();

        for (const folder of migrationFolders) {
            const alreadyApplied = await client.$queryRawUnsafe<{ name: string }[]>(
                `SELECT name FROM "_beat_manager_migrations" WHERE name = ?`,
                folder,
            );
            if (alreadyApplied.length > 0)
                continue;

            const sqlPath = path.join(migrationsDir, folder, 'migration.sql');
            if (!fs.existsSync(sqlPath))
                continue;

            const sql = fs.readFileSync(sqlPath, 'utf-8');

            const statements = sql
                .split(';')
                .map((s) => s.trim())
                .filter((s) => s.length > 0 && !s.startsWith('--'));

            for (const statement of statements)
                await client.$executeRawUnsafe(statement);

            await client.$executeRawUnsafe(`INSERT INTO "_beat_manager_migrations" (name) VALUES (?)`, folder);
            Logger.log(`Применена миграция: ${folder}`, 'Bootstrap');
        }
    } catch (err) {
        Logger.error(`Не удалось применить миграции (packaged): ${(err as Error).message}`, 'Bootstrap');
    } finally {
        await client.$disconnect();
    }
}

async function bootstrap() {
    await runMigrations();

    const app = await NestFactory.create(AppModule, {
        logger: ['log', 'warn', 'error'],
    });

    app.enableCors({
        origin: ['tauri://localhost', 'http://localhost:1420', 'http://127.0.0.1:1420'],
    });

    app.useGlobalPipes(
        new ValidationPipe({
            transform: true,
            whitelist: true,
            forbidNonWhitelisted: false,
        }),
    );

    await app.listen(PORT, '127.0.0.1');
    Logger.log(`BM backend доступен на http://127.0.0.1:${PORT}`, 'Bootstrap');
}

bootstrap().catch((err) => {
    Logger.error(`Не удалось поднять backend: ${err.message}`, 'Bootstrap');
    process.exit(1);
});
