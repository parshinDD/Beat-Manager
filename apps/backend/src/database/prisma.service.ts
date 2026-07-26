import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { getDatabaseUrl } from "./database-path";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(PrismaService.name);

    constructor() {
        super({
            datasources: {
                db: {url: getDatabaseUrl()},
            },
        });
    }

    async onModuleInit() {
        await this.$connect();
        this.logger.log(`SQLite подключена: ${getDatabaseUrl()}`);
    }

    async onModuleDestroy() {
        await this.$disconnect();
    }
}
