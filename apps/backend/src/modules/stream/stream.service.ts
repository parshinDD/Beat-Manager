import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { spawn } from "child_process";
import { resolveYtDlpPath } from "../../common/ytdlp-binary";

@Injectable()
export class StreamService {
    private readonly logger = new Logger(StreamService.name);

    private readonly urlCache = new Map<string, { url: string; expiresAt: number }>();
    private readonly CACHE_TTL_MS = 1000 * 60 * 30;

    async resolveDirectAudioUrl(youtubeId: string): Promise<string> {
        const cached = this.urlCache.get(youtubeId);
        if (cached && cached.expiresAt > Date.now())
            return cached.url;

        const ytDlpPath = resolveYtDlpPath();
        const url = `https://www.youtube.com/watch?v=${youtubeId}`;

        return new Promise((resolve, reject) => {
            const proc = spawn(ytDlpPath, [
                url,
                '-f',
                'bestaudio[ext=m4a]/bestaudio/best',
                '-g',
                '--no-warnings',
            ]);

            let stdout = '';
            let stderr = '';

            proc.stdout.on('data', (chunk) => (stdout += chunk.toString()));
            proc.stderr.on('data', (chunk) => (stderr += chunk.toString()));

            proc.on('close', (code) => {
                const directUrl = stdout.trim().split('\n')[0];
                if (code !== 0 || !directUrl) {
                    this.logger.error(`Не удалось получить аудио-ссылку для ${youtubeId}: ${stderr}`);
                    reject(new NotFoundException('Не удалось получить аудио'));
                    return;
                }

                this.urlCache.set(youtubeId, {
                    url: directUrl,
                    expiresAt: Date.now() + this.CACHE_TTL_MS,
                });
                resolve(directUrl);
            });
        });
    }
}
