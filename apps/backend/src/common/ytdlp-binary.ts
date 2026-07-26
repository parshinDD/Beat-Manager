import * as path from "path";
import * as fs from "fs";

export function resolveYtDlpPath(): string {
    const binName = process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp';

    const candidates = [
        // PROD
        path.join(path.dirname(process.execPath), 'bin', binName),
        // DEV
        path.join(__dirname, '..', '..', 'bin', binName),
        path.join(process.cwd(), 'bin', binName),
    ];

    for (const candidate of candidates) {
        if (fs.existsSync(candidate))
            return candidate;
    }

    return binName;
}

export function resolveFfmpegPath(): string {
    const binName = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';

    const candidates = [
        // PROD
        path.join(path.dirname(process.execPath), 'bin', binName),
        // DEV
        path.join(__dirname, '..', '..', 'bin', binName),
        path.join(process.cwd(), 'bin', binName),
    ];

    for (const candidate of candidates) {
        if (fs.existsSync(candidate)) {
            return candidate;
        }
    }

    return binName;
}
