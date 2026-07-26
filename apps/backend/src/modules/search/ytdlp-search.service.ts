import { Injectable, Logger, InternalServerErrorException } from "@nestjs/common";
import { spawn } from "child_process";
import { resolveYtDlpPath } from "../../common/ytdlp-binary";

export interface YtDlpSearchResult {
    id: string;
    title: string;
    channel: string;
    duration: number | null;
    thumbnail: string | null;
    view_count: number | null;
    upload_date: string | null;
    webpage_url: string;
}

@Injectable()
export class YtDlpSearchService {
    private readonly logger = new Logger(YtDlpSearchService.name);

    async search(query: string, limit: number): Promise<YtDlpSearchResult[]> {
        const ytDlpPath = resolveYtDlpPath();
        const searchQuery = `ytsearch${limit}:${query}`;

        const args = [
            searchQuery,
            '--dump-json',
            '--no-flat-playlist',
            '--no-warnings',
            '--skip-download',
            '--no-playlist',
        ];

        return new Promise((resolve, reject) => {
            const proc = spawn(ytDlpPath, args);
            let stdout = '';
            let stderr = '';

            proc.stdout.on('data', (chunk) => (stdout += chunk.toString()));
            proc.stderr.on('data', (chunk) => (stderr += chunk.toString()));

            proc.on('error', (err) => {
                this.logger.error(`Не удалось запустить yt-dlp: ${err.message}`);
                reject(new InternalServerErrorException('yt-dlp недоступен. Проверьте установку.'));
            });

            proc.on('close', (code) => {
                if (code !== 0 && !stdout.trim()) {
                    this.logger.error(`yt-dlp завершился с кодом ${code}: ${stderr}`);
                    reject(new InternalServerErrorException('Ой... Кажется не могу достучаться до YouTube'));
                    return;
                }

                try {
                    const results = stdout
                        .trim()
                        .split('\n')
                        .filter(Boolean)
                        .map((line) => JSON.parse(line))
                        .map((raw): YtDlpSearchResult => ({
                            id: raw.id,
                            title: raw.title,
                            channel: raw.channel || raw.uploader || 'Unknown',
                            duration: raw.duration ?? null,
                            thumbnail: raw.thumbnail ?? null,
                            view_count: raw.view_count ?? null,
                            upload_date: raw.upload_date ?? null,
                            webpage_url: raw.webpage_url || `https://www.youtube.com/watch?v=${raw.id}`,
                        }));
                    resolve(results);
                } catch (parseError) {
                    this.logger.error(`Не удалось распарсить вывод yt-dlp: ${parseError}`);
                    reject(new InternalServerErrorException('Не могу обработать результаты поиска, попробуйте еще раз'));
                }
            });
        });
    }
}
