import { Body, Controller, Delete, Get, Param, Post, Query } from "@nestjs/common";
import { FavoritesService } from "./favorites.service";
import { AddFavoriteDto } from "./dto/add-favorite.dto";

@Controller('api/favorites')
export class FavoritesController {
    constructor(private readonly favoritesService: FavoritesService) {
    }

    @Post()
    add(@Body() dto: AddFavoriteDto) {
        return this.favoritesService.add(dto);
    }

    @Delete(':beatId')
    remove(@Param('beatId') beatId: string) {
        return this.favoritesService.remove(beatId);
    }

    @Get()
    list(@Query('playlist') playlist?: string) {
        return this.favoritesService.list(playlist);
    }

    @Get('playlists/all')
    listPlaylists() {
        return this.favoritesService.listPlaylists();
    }
}
