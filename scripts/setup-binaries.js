const https = require('https');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const IS_WIN = process.platform === 'win32';
const IS_MAC = process.platform === 'darwin';

const YTDLP_URLS = {
    win32: 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe',
    darwin: 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_macos',
    linux: 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp',
};

const targets = [
    path.join(__dirname, '..', 'apps', 'backend', 'bin'),
    path.join(__dirname, '..', 'apps', 'desktop', 'src-tauri', 'binaries', 'bin'),
];

async function main() {
    for (const dir of targets)
        fs.mkdirSync(dir, {recursive: true});

    await downloadYtDlp();
    ensureFfmpeg();

    console.log('\nГотово. yt-dlp и ffmpeg установлены в:');
    targets.forEach((t) => console.log(`  - ${t}`));
}

function downloadYtDlp() {
    const url = YTDLP_URLS[process.platform];
    if (!url)
        throw new Error(`Неподдерживаемая платформа: ${process.platform}`);

    const binName = IS_WIN ? 'yt-dlp.exe' : 'yt-dlp';

    return Promise.all(
        targets.map(
            (dir) =>
                new Promise((resolve, reject) => {
                    const dest = path.join(dir, binName);
                    console.log(`Скачивание yt-dlp -> ${dest}`);
                    downloadFile(url, dest)
                        .then(() => {
                            if (!IS_WIN)
                                fs.chmodSync(dest, 0o755);
                            resolve();
                        })
                        .catch(reject);
                }),
        ),
    );
}

function downloadFile(url, dest, redirectCount = 0) {
    return new Promise((resolve, reject) => {
        if (redirectCount > 5)
            return reject(new Error('Слишком много редиректов'));

        https
            .get(url, (res) => {
                if (res.statusCode === 301 || res.statusCode === 302)
                    return downloadFile(res.headers.location, dest, redirectCount + 1).then(resolve, reject);

                if (res.statusCode !== 200)
                    return reject(new Error(`Не удалось скачать ${url}: HTTP ${res.statusCode}`));

                const file = fs.createWriteStream(dest);
                res.pipe(file);
                file.on('finish', () => file.close(resolve));
            })
            .on('error', reject);
    });
}

function ensureFfmpeg() {
    try {
        execSync('ffmpeg -version', {stdio: 'ignore'});
        console.log('ffmpeg найден в системном PATH - используется он.');

        const systemFfmpeg = IS_WIN ? execSync('where ffmpeg').toString().split('\n')[0].trim() : execSync('which ffmpeg').toString().trim();

        for (const dir of targets) {
            const dest = path.join(dir, IS_WIN ? 'ffmpeg.exe' : 'ffmpeg');
            fs.copyFileSync(systemFfmpeg, dest);
            if (!IS_WIN)
                fs.chmodSync(dest, 0o755);
        }
    } catch {
        console.warn(
            '\nffmpeg не найден в системе. Убедитесь, что его бинарник доступен в проекте'
        );
    }
}

main().catch((err) => {
    console.error('Ошибка настройки бинарников:', err.message);
    process.exit(1);
});
