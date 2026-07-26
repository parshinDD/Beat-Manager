import { Controller, Get, Param, Res, Logger, Headers } from "@nestjs/common";
import type { Response } from "express";
import { StreamService } from "./stream.service";
import { PrismaService } from "../../database/prisma.service";

@Controller('api/stream')
export class StreamController {
    private readonly logger = new Logger(StreamController.name);

    constructor(
        private readonly streamService: StreamService,
        private readonly prisma: PrismaService,
    ) {
    }

    @Get(':youtubeId')
    async stream(
        @Param('youtubeId') youtubeId: string,
        @Res() res: Response,
        @Headers('range') range?: string,
    ) {
        const directUrl = await this.streamService.resolveDirectAudioUrl(youtubeId);

        const upstreamHeaders: Record<string, string> = {};
        if (range)
          upstreamHeaders['Range'] = range;

        const upstream = await fetch(directUrl, {headers: upstreamHeaders});

        if (!upstream.ok && upstream.status !== 206) {
            res.status(502).json({message: 'Не удалось получить аудио-поток'});
            return;
        }

        res.status(upstream.status === 206 ? 206 : 200);
        res.setHeader('Content-Type', upstream.headers.get('content-type') || 'audio/mp4');
        res.setHeader('Accept-Ranges', 'bytes');

        const contentLength = upstream.headers.get('content-length');
        if (contentLength)
          res.setHeader('Content-Length', contentLength);

        const contentRange = upstream.headers.get('content-range');
        if (contentRange)
          res.setHeader('Content-Range', contentRange);

        this.prisma.playHistory
            .create({data: {beatId: await this.resolveInternalBeatId(youtubeId)}})
            .catch((err) => this.logger.warn(`Не удалось записать в историю: ${err.message}`));

        if (!upstream.body) {
            res.end();
            return;
        }

        const reader = upstream.body.getReader();
        const pump = async () => {
            try {
                while (true) {
                    const {done, value} = await reader.read();
                    if (done)
                      break;

                    res.write(Buffer.from(value));
                }
            } catch (err) {
                this.logger.warn(`Стрим прерван: ${(err as Error).message}`);
            } finally {
                res.end();
            }
        };

        pump();
    }

    private async resolveInternalBeatId(youtubeId: string): Promise<string> {
        const beat = await this.prisma.beat.findUnique({where: {youtubeId}});
        return beat?.id ?? youtubeId;
    }
}
