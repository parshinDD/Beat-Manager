import { Injectable } from "@nestjs/common";

export interface ParsedBeatMeta {
    bpm: number | null;
    musicKey: string | null;
    artistTag: string | null;
    cleanTitle: string;
}

const NOTE_PATTERN = '[A-G](?:#|b|sharp|flat)?';

@Injectable()
export class TitleParserService {
    parse(rawTitle: string): ParsedBeatMeta {
        const bpm = this.extractBpm(rawTitle);
        const musicKey = this.extractKey(rawTitle);
        const artistTag = this.extractArtist(rawTitle);

        return {
            bpm,
            musicKey,
            artistTag,
            cleanTitle: rawTitle.trim(),
        };
    }

    private extractBpm(title: string): number | null {
        const patterns = [
            /(\d{2,3})\s*-?\s*bpm/i,
            /bpm\s*[:\-]?\s*(\d{2,3})/i,
            /tempo\s*[:\-]?\s*(\d{2,3})/i,
            /@\s*(\d{2,3})\s*bpm/i,
        ];

        for (const pattern of patterns) {
            const match = title.match(pattern);
            if (match) {
                const value = parseInt(match[1], 10);
                if (value >= 40 && value <= 220)
                    return value;
            }
        }

        return null;
    }

    private extractKey(title: string): string | null {
        const patterns = [
            new RegExp(`key\\s*[:\\-]?\\s*(${NOTE_PATTERN}\\s*(?:min|maj|minor|major)?)`, 'i'),
            new RegExp(`(${NOTE_PATTERN})\\s*(minor|major|min|maj)\\b`, 'i'),
            new RegExp(`\\bin\\s+(${NOTE_PATTERN}m?)\\b`, 'i'),
        ];

        for (const pattern of patterns) {
            const match = title.match(pattern);
            if (match)
                return this.normalizeKey(match[0]);
        }
        return null;
    }

    private normalizeKey(raw: string): string {
        const cleaned = raw
            .replace(/key\s*[:\-]?\s*/i, '')
            .replace(/sharp/i, '#')
            .replace(/flat/i, 'b')
            .trim();

        const isMinor = /min/i.test(cleaned);
        const isMajor = /maj/i.test(cleaned);
        const noteMatch = cleaned.match(new RegExp(NOTE_PATTERN, 'i'));
        if (!noteMatch)
          return cleaned;

        const note = noteMatch[0].replace(/sharp/i, '#').replace(/flat/i, 'b');
        if (isMinor)
          return `${note} Minor`;

        if (isMajor)
          return `${note} Major`;

        return note;
    }

    private extractArtist(title: string): string | null {
        const match = title.match(/^[\[\(]?\s*(?:FREE\)?\]?)?\s*([A-Za-z0-9$&.,'\s]+?)\s*(?:x\s+[A-Za-z0-9$&.,'\s]+?\s*)?type\s*beat/i);
        if (match)
            return match[1].trim().replace(/^(free|prod\.?)\s*/i, '').trim();

        return null;
    }
}
