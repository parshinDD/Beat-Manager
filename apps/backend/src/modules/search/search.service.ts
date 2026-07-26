import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service";
import { YtDlpSearchService } from "./ytdlp-search.service";
import { TitleParserService } from "./title-parser.service";
import { SearchBeatsDto } from "./dto/search-beats.dto";
import { Beat } from "@prisma/client";

@Injectable()
export class SearchService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly ytDlp: YtDlpSearchService,
        private readonly titleParser: TitleParserService,
    ) {
    }

    async search(dto: SearchBeatsDto): Promise<Beat[]> {
        const query = `${dto.artist} free type beat`.trim();
        const rawResults = await this.ytDlp.search(query, dto.limit ?? 20);

        const beats: Beat[] = [];

        for (const raw of rawResults) {
            const meta = this.titleParser.parse(raw.title);

            const beat = await this.prisma.beat.upsert({
                where: {youtubeId: raw.id},
                update: {
                    title: raw.title,
                    channelName: raw.channel,
                    bpm: meta.bpm,
                    musicKey: meta.musicKey,
                    artistTag: meta.artistTag,
                    viewCount: raw.view_count,
                },
                create: {
                    youtubeId: raw.id,
                    title: raw.title,
                    channelName: raw.channel,
                    artistTag: meta.artistTag,
                    durationSec: raw.duration ?? 0,
                    thumbnail: raw.thumbnail,
                    bpm: meta.bpm,
                    musicKey: meta.musicKey,
                    viewCount: raw.view_count,
                    publishedAt: this.parseUploadDate(raw.upload_date),
                    sourceUrl: raw.webpage_url,
                },
            });

            beats.push(beat);
        }

        return this.applyFilters(beats, dto);
    }

    private applyFilters(beats: Beat[], dto: SearchBeatsDto): Beat[] {
        let filtered = beats;

        if (dto.bpm) {
            const tolerance = dto.bpmTolerance ?? 3;
            filtered = filtered.filter((b) => b.bpm !== null && Math.abs(b.bpm - dto.bpm!) <= tolerance);
        }

        if (dto.musicKey) {
            const target = dto.musicKey.toLowerCase().replace(/\s+/g, '');
            filtered = filtered.filter(
                (b) => b.musicKey !== null && b.musicKey.toLowerCase().replace(/\s+/g, '').includes(target),
            );
        }

        return filtered;
    }

    private parseUploadDate(uploadDate: string | null): Date | null {
        if (!uploadDate || uploadDate.length !== 8)
            return null;

        const year = uploadDate.slice(0, 4);
        const month = uploadDate.slice(4, 6);
        const day = uploadDate.slice(6, 8);

        return new Date(`${year}-${month}-${day}`);
    }
}
