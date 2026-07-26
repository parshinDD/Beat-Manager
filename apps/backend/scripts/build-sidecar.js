const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const TARGETS = {
    'x86_64-pc-windows-msvc': {pkgTarget: 'node18-win-x64', ext: '.exe'},
    'x86_64-unknown-linux-gnu': {pkgTarget: 'node18-linux-x64', ext: ''},
    'x86_64-apple-darwin': {pkgTarget: 'node18-macos-x64', ext: ''},
    'aarch64-apple-darwin': {pkgTarget: 'node18-macos-arm64', ext: ''},
};

const outDir = path.join(__dirname, '..', '..', 'desktop', 'src-tauri', 'binaries');
fs.mkdirSync(outDir, {recursive: true});

const currentTargetKey = resolveCurrentTarget();
const {pkgTarget, ext} = TARGETS[currentTargetKey];

const outFile = path.join(outDir, `beat-manager-backend-${currentTargetKey}${ext}`);

checkLibphonenumberOverride();

console.log(`Сборка sidecar: ${pkgTarget} -> ${outFile}`);
execSync(`npx pkg dist/main.js --target ${pkgTarget} --output "${outFile}"`, {
    stdio: 'inherit',
    cwd: path.join(__dirname, '..'),
});

const prismaEngineDir = path.join(__dirname, '..', 'node_modules', '.prisma', 'client');
const targetPrismaDir = path.join(outDir, 'prisma-engine');
if (fs.existsSync(prismaEngineDir)) {
    fs.cpSync(prismaEngineDir, targetPrismaDir, {recursive: true});
    console.log(`Prisma engine скопирован в ${targetPrismaDir}`);
}

console.log('Успешно. Проверь бинарники yt-dlp и ffmpeg в desktop/src-tauri/binaries/bin/');

function resolveCurrentTarget() {
    const platform = process.platform;
    const arch = process.arch;
    if (platform === 'win32')
        return 'x86_64-pc-windows-msvc';

    if (platform === 'linux')
        return 'x86_64-unknown-linux-gnu';

    if (platform === 'darwin')
        return arch === 'arm64' ? 'aarch64-apple-darwin' : 'x86_64-apple-darwin';

    throw new Error(`Неподдерживаемая платформа: ${platform}`);
}

function checkLibphonenumberOverride() {
    let pkgJsonPath;
    try {
        pkgJsonPath = require.resolve('libphonenumber-js/package.json', {
            paths: [path.join(__dirname, '..')],
        });
    } catch {
        return;
    }

    const pkgJson = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf-8'));
    if (pkgJson.version !== '1.0.0-stub') {
        console.warn(
            '\nВНИМАНИЕ: libphonenumber-js не подменен заглушкой (overrides не применились).\n'
        );
    } else {
        console.log('libphonenumber-js подменен заглушкой через overrides - ОК');
    }
}
