import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service";

@Injectable()
export class LibraryService {
    constructor(private readonly prisma: PrismaService) {
    }

    async getHome() {
        const [recentHistory, downloaded, favoritesCount, recentArtists] = await Promise.all([
            this.getRecentlyPlayed(10),
            this.prisma.beat.findMany({
                where: {download: {status: 'done'}},
                include: {download: true, favorite: true},
                orderBy: {updatedAt: 'desc'},
                take: 10,
            }),
            this.prisma.favorite.count(),
            this.getFrequentArtists(6),
        ]);

        return {
            recentlyPlayed: recentHistory,
            recentlyDownloaded: downloaded,
            favoritesCount,
            frequentArtists: recentArtists,
        };
    }

    private async getRecentlyPlayed(limit: number) {
        const history = await this.prisma.playHistory.findMany({
            orderBy: {playedAt: 'desc'},
            take: limit * 3,
        });

        const seen = new Set<string>();
        const uniqueBeatIds: string[] = [];
        for (const h of history) {
            if (!seen.has(h.beatId)) {
                seen.add(h.beatId);
                uniqueBeatIds.push(h.beatId);
            }
            if (uniqueBeatIds.length >= limit)
                break;
        }

        const beats = await this.prisma.beat.findMany({
            where: {id: {in: uniqueBeatIds}},
            include: {download: true, favorite: true},
        });

        const beatMap = new Map(beats.map((b) => [b.id, b]));
        return uniqueBeatIds.map((id) => beatMap.get(id)).filter(Boolean);
    }

    private async getFrequentArtists(limit: number): Promise<string[]> {
        const beats = await this.prisma.beat.findMany({
            where: {artistTag: {not: null}},
            select: {artistTag: true},
        });

        const counts = new Map<string, number>();
        for (const b of beats) {
            if (!b.artistTag)
                continue;

            counts.set(b.artistTag, (counts.get(b.artistTag) ?? 0) + 1);
        }

        return [...counts.entries()]
            .sort((a, b) => b[1] - a[1])
            .slice(0, limit)
            .map(([artist]) => artist);
    }
}
