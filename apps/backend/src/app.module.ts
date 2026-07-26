import { Module } from "@nestjs/common";
import { DatabaseModule } from "./database/database.module";
import { SearchModule } from "./modules/search/search.module";
import { StreamModule } from "./modules/stream/stream.module";
import { DownloadsModule } from "./modules/downloads/downloads.module";
import { FavoritesModule } from "./modules/favorites/favorites.module";
import { LibraryModule } from "./modules/library/library.module";

@Module({
    imports: [DatabaseModule, SearchModule, StreamModule, DownloadsModule, FavoritesModule, LibraryModule],
})
export class AppModule {
}
