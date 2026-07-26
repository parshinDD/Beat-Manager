import * as os from "os";
import * as path from "path";
import * as fs from "fs";

export function getAppDataDir(): string {
    const platform = process.platform;
    let base: string;

    if (platform === 'win32') {
        base = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
    } else if (platform === 'darwin') {
        base = path.join(os.homedir(), 'Library', 'Application Support');
    } else {
        base = process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share');
    }

    const appDir = path.join(base, 'BeatManager');
    if (!fs.existsSync(appDir)) {
        fs.mkdirSync(appDir, {recursive: true});
    }
    return appDir;
}

export function getDatabaseUrl(): string {
    const dbPath = path.join(getAppDataDir(), 'beat-manager.db');
    return `file:${dbPath}`;
}

export function getDownloadsDir(): string {
    const dir = path.join(getAppDataDir(), 'downloads');
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, {recursive: true});
    }
    return dir;
}

export function getTempStreamDir(): string {
    const dir = path.join(getAppDataDir(), 'stream-cache');
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, {recursive: true});
    }
    return dir;
}
