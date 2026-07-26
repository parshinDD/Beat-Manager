import { Body, Controller, Get, Param, Post, Res, NotFoundException } from "@nestjs/common";
import type { Response } from "express";
import * as fs from "fs";
import { DownloadsService } from "./downloads.service";
import { CreateDownloadDto } from "./dto/create-download.dto";

@Controller('api/downloads')
export class DownloadsController {
    constructor(private readonly downloadsService: DownloadsService) {
    }

    @Post()
    create(@Body() dto: CreateDownloadDto) {
        return this.downloadsService.createDownload(dto);
    }

    @Get()
    listAll() {
        return this.downloadsService.listAll();
    }

    @Get(':beatId/status')
    getStatus(@Param('beatId') beatId: string) {
        return this.downloadsService.getStatus(beatId);
    }

    @Get(':beatId/file/:format')
    async getFile(
        @Param('beatId') beatId: string,
        @Param('format') format: 'mp3' | 'wav',
        @Res() res: Response,
    ) {
        const download = await this.downloadsService.getStatus(beatId);
        const filePath = format === 'mp3' ? download.mp3Path : download.wavPath;

        if (!filePath || !fs.existsSync(filePath))
            throw new NotFoundException('Файл не найден на диске');

        res.setHeader('Content-Type', format === 'mp3' ? 'audio/mpeg' : 'audio/wav');
        fs.createReadStream(filePath).pipe(res);
    }
}
