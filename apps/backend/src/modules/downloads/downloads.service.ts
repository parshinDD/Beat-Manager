import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { spawn } from "child_process";
import * as path from "path";
import * as fs from "fs";
import { PrismaService } from "../../database/prisma.service";
import { resolveYtDlpPath, resolveFfmpegPath } from "../../common/ytdlp-binary";
import { getDownloadsDir } from "../../database/database-path";
import { CreateDownloadDto } from "./dto/create-download.dto";
import { Download, Beat } from "@prisma/client";

@Injectable()
export class DownloadsService {
    private readonly logger = new Logger(DownloadsService.name);

    constructor(private readonly prisma: PrismaService) {
    }

    async createDownload(dto: CreateDownloadDto): Promise<Download> {
        const beat = await this.prisma.beat.findUnique({where: {id: dto.beatId}});
        if (!beat)
            throw new NotFoundException('Аудио не найдено');

        const existing = await this.prisma.download.findUnique({where: {beatId: beat.id}});
        const download =
            existing ??
            (await this.prisma.download.create({
                data: {beatId: beat.id, status: 'pending'},
            }));

        this.runDownload(beat.id, beat.youtubeId, this.sanitizeFilename(beat.title), dto.format).catch(
            (err) => this.logger.error(`Ошибка скачивания для ${beat.id}: ${err.message}`),
        );

        return this.prisma.download.update({
            where: {id: download.id},
            data: {status: 'downloading', errorMsg: null},
        });
    }

    async getStatus(beatId: string): Promise<Download> {
        const download = await this.prisma.download.findUnique({where: {beatId}});
        if (!download)
            throw new NotFoundException('Загрузка не найдена');

        return download;
    }

    async listAll(): Promise<(Beat & { download: Download | null })[]> {
        return this.prisma.beat.findMany({
            where: {download: {status: 'done'}},
            include: {download: true},
            orderBy: {updatedAt: 'desc'},
        });
    }

    private async runDownload(
        beatId: string,
        youtubeId: string,
        filenameSafe: string,
        format: 'mp3' | 'wav' | 'both',
    ): Promise<void> {
        const outDir = getDownloadsDir();
        const results: { mp3Path?: string; wavPath?: string; mp3Size?: number; wavSize?: number } = {};

        try {
            if (format === 'mp3' || format === 'both') {
                const mp3Path = path.join(outDir, `${filenameSafe}.mp3`);
                await this.extractAudio(youtubeId, mp3Path, 'mp3');
                results.mp3Path = mp3Path;
                results.mp3Size = fs.statSync(mp3Path).size;
            }

            if (format === 'wav' || format === 'both') {
                const wavPath = path.join(outDir, `${filenameSafe}.wav`);
                await this.extractAudio(youtubeId, wavPath, 'wav');
                results.wavPath = wavPath;
                results.wavSize = fs.statSync(wavPath).size;
            }

            await this.prisma.download.update({
                where: {beatId},
                data: {
                    status: 'done',
                    mp3Path: results.mp3Path,
                    wavPath: results.wavPath,
                    fileSizeMp3: results.mp3Size,
                    fileSizeWav: results.wavSize,
                },
            });
        } catch (err) {
            await this.prisma.download.update({
                where: {beatId},
                data: {status: 'error', errorMsg: (err as Error).message},
            });
            throw err;
        }
    }

    private extractAudio(youtubeId: string, outputPath: string, format: 'mp3' | 'wav'): Promise<void> {
        const ytDlpPath = resolveYtDlpPath();
        const ffmpegPath = resolveFfmpegPath();
        const url = `https://www.youtube.com/watch?v=${youtubeId}`;

        const args = [
            url,
            '-x',
            '--audio-format',
            format,
            '--audio-quality',
            format === 'mp3' ? '0' : '0',
            '--ffmpeg-location',
            ffmpegPath,
            '-o',
            outputPath.replace(/\.(mp3|wav)$/, '.%(ext)s'),
            '--no-warnings',
            '--no-playlist',
        ];

        return new Promise((resolve, reject) => {
            const proc = spawn(ytDlpPath, args);
            let stderr = '';

            proc.stderr.on('data', (chunk) => (stderr += chunk.toString()));
            proc.on('error', (err) => reject(err));
            proc.on('close', (code) => {
                if (code !== 0) {
                    reject(new Error(`yt-dlp / ffmpeg упали с ошибкой: ${stderr.slice(-500)}`));
                    return;
                }
                resolve();
            });
        });
    }

    private sanitizeFilename(title: string): string {
        return title
            .replace(/[\\/:*?"<>|]/g, '')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 120);
    }
}
