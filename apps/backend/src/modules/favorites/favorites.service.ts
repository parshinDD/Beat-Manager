import { Injectable, ConflictException, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service";
import { AddFavoriteDto } from "./dto/add-favorite.dto";

@Injectable()
export class FavoritesService {
    constructor(private readonly prisma: PrismaService) {
    }

    async add(dto: AddFavoriteDto) {
        const beat = await this.prisma.beat.findUnique({where: {id: dto.beatId}});
        if (!beat)
          throw new NotFoundException('Аудио не найдено');

        const existing = await this.prisma.favorite.findUnique({where: {beatId: dto.beatId}});
        if (existing)
          throw new ConflictException('Уже в избранном');

        return this.prisma.favorite.create({
            data: {beatId: dto.beatId, playlist: dto.playlist},
        });
    }

    async remove(beatId: string) {
        await this.prisma.favorite.delete({where: {beatId}});

        return {success: true};
    }

    async list(playlist?: string) {
        return this.prisma.favorite.findMany({
            where: playlist ? {playlist} : undefined,
            include: {beat: {include: {download: true}}},
            orderBy: {addedAt: 'desc'},
        });
    }

    async listPlaylists(): Promise<string[]> {
        const favorites = await this.prisma.favorite.findMany({
            where: {playlist: {not: null}},
            select: {playlist: true},
            distinct: ['playlist'],
        });

        return favorites.map((f) => f.playlist!).filter(Boolean);
    }
}
