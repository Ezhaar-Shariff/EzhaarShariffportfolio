import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const uploadedDir =
  'C:/Users/ezhaa/.gemini/antigravity/brain/1b016509-5972-439d-988b-1e756cf2d5ae/.user_uploaded';

const sourcesDir = path.join(rootDir, 'assets', 'portraits', 'sources');
const portraitsOutDir = path.join(rootDir, 'assets', 'portraits');
const eduOutDir = path.join(rootDir, 'assets', 'images', 'edu');
const dataOutDir = path.join(rootDir, 'assets', 'data');
const iconsOutDir = path.join(rootDir, 'assets', 'icons');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

const PORTRAIT_MAP = [
  {
    name: 'portrait-particle',
    srcFile: 'media_1796268543224_26b0bceb.jpg',
    fallbackRepo: 'Me.jpg',
    cropTopRatio: 0,
    isDarkKeyed: false,
    cropGravity: 'top'
  },
  {
    name: 'portrait-editorial',
    srcFile: 'media_1796262943537_0f76ba40.jpg',
    fallbackRepo: 'Me.jpg',
    cropTopRatio: 0.055,
    isDarkKeyed: false,
    cropGravity: 'top'
  },
  {
    name: 'portrait-mindset',
    srcFile: 'media_1796262943470_b529193c.jpg',
    fallbackRepo: 'Me.jpg',
    cropTopRatio: 0,
    isDarkKeyed: false,
    cropGravity: 'top'
  },
  {
    name: 'portrait-valedictory',
    srcFile: 'media_1796262943452_24da89f9.jpg',
    fallbackRepo: 'Me.jpg',
    cropTopRatio: 0,
    isDarkKeyed: false,
    cropGravity: 'top'
  },
  {
    name: 'portrait-closing',
    srcFile: '__USE_REPO_ME__',
    fallbackRepo: 'Me.jpg',
    cropTopRatio: 0,
    isDarkKeyed: false,
    cropGravity: 'top'
  }
];

async function stageSourcePortraits() {
  ensureDir(sourcesDir);
  for (const item of PORTRAIT_MAP) {
    const dest = path.join(sourcesDir, `${item.name}.jpg`);
    const uploadedPath = path.join(uploadedDir, item.srcFile);
    if (item.srcFile !== '__USE_REPO_ME__' && fs.existsSync(uploadedPath)) {
      fs.copyFileSync(uploadedPath, dest);
    } else {
      const repoFallback = path.join(rootDir, item.fallbackRepo);
      if (fs.existsSync(repoFallback)) {
        fs.copyFileSync(repoFallback, dest);
      }
    }
  }
}

/**
 * Flood-fills bright white studio background connected to outer image borders
 * so the formal suit portrait blends cleanly onto Void Black (#08090B).
 */
async function createDarkKeyedPortrait(sourcePath) {
  const { data, info } = await sharp(sourcePath)
    .rotate()
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height, channels } = info;
  const visited = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0;
  let tail = 0;

  const isBgPixel = (idx) => {
    const o = idx * channels;
    return data[o] > 224 && data[o + 1] > 224 && data[o + 2] > 224;
  };

  for (let x = 0; x < width; x++) {
    const top = x;
    const bottom = (height - 1) * width + x;
    if (!visited[top] && isBgPixel(top)) {
      visited[top] = 1;
      queue[tail++] = top;
    }
    if (!visited[bottom] && isBgPixel(bottom)) {
      visited[bottom] = 1;
      queue[tail++] = bottom;
    }
  }
  for (let y = 0; y < height; y++) {
    const left = y * width;
    const right = y * width + (width - 1);
    if (!visited[left] && isBgPixel(left)) {
      visited[left] = 1;
      queue[tail++] = left;
    }
    if (!visited[right] && isBgPixel(right)) {
      visited[right] = 1;
      queue[tail++] = right;
    }
  }

  while (head < tail) {
    const cur = queue[head++];
    const x = cur % width;
    const y = (cur - x) / width;
    const neighbors = [
      x > 0 ? cur - 1 : -1,
      x < width - 1 ? cur + 1 : -1,
      y > 0 ? cur - width : -1,
      y < height - 1 ? cur + width : -1
    ];
    for (const n of neighbors) {
      if (n >= 0 && !visited[n] && isBgPixel(n)) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    }
  }

  for (let i = 0; i < width * height; i++) {
    if (visited[i]) {
      const o = i * channels;
      data[o] = 8;
      data[o + 1] = 9;
      data[o + 2] = 11;
      data[o + 3] = 255;
    }
  }

  return { data, width, height, channels };
}

async function optimizePortraits() {
  ensureDir(portraitsOutDir);
  const widths = [480, 960];

  for (const item of PORTRAIT_MAP) {
    const srcPath = path.join(sourcesDir, `${item.name}.jpg`);
    if (!fs.existsSync(srcPath)) {
      console.warn(`Missing source portrait: ${srcPath}`);
      continue;
    }

    let basePipeline;
    let baseBuffer;

    if (item.isDarkKeyed) {
      const keyed = await createDarkKeyedPortrait(srcPath);
      basePipeline = sharp(keyed.data, {
        raw: { width: keyed.width, height: keyed.height, channels: keyed.channels }
      });
      baseBuffer = await basePipeline
        .modulate({ saturation: 0.85 })
        .jpeg({ quality: 92 })
        .toBuffer();
    } else {
      const meta = await sharp(srcPath).rotate().metadata();
      basePipeline = sharp(srcPath).rotate();
      if (item.cropTopRatio > 0 && meta.height && meta.width) {
        const cropTop = Math.round(meta.height * item.cropTopRatio);
        basePipeline = basePipeline.extract({
          left: 0,
          top: cropTop,
          width: meta.width,
          height: meta.height - cropTop
        });
      }
      baseBuffer = await basePipeline
        .modulate({ saturation: item.name === 'portrait-valedictory' ? 0.92 : 0.88 })
        .jpeg({ quality: 92 })
        .toBuffer();
    }

    // Generate responsive 1:1 compact square-cropped portraits centered cleanly on face
    for (const w of widths) {
      const resized = sharp(baseBuffer).resize(w, w, {
        fit: 'cover',
        position: item.cropGravity
      });
      await resized.clone().avif({ quality: 64 }).toFile(path.join(portraitsOutDir, `${item.name}-${w}.avif`));
      await resized.clone().webp({ quality: 84 }).toFile(path.join(portraitsOutDir, `${item.name}-${w}.webp`));
      await resized.clone().jpeg({ quality: 88, mozjpeg: true }).toFile(path.join(portraitsOutDir, `${item.name}-${w}.jpg`));
    }
    console.log(`Processed responsive portraits for ${item.name}`);
  }

  const outPath = path.join(dataOutDir, 'portrait-meshes.json');
  if (fs.existsSync(outPath)) {
    fs.unlinkSync(outPath);
  }
  console.log('Processed all responsive portrait derivatives cleanly.');
}

async function optimizeEducationLogos() {
  ensureDir(eduOutDir);
  const logos = [
    { src: 'presidency-university-logo.webp', out: 'presidency' },
    { src: 'Theoxfordcollegescience.jpg', out: 'oxford' },
    { src: 'surana college.jpeg', out: 'surana' }
  ];

  for (const logo of logos) {
    const srcPath = path.join(rootDir, logo.src);
    if (!fs.existsSync(srcPath)) continue;
    const pipe = sharp(srcPath).rotate().resize(160, 160, { fit: 'cover' });
    await pipe.clone().webp({ quality: 85 }).toFile(path.join(eduOutDir, `${logo.out}.webp`));
    await pipe.clone().jpeg({ quality: 85, mozjpeg: true }).toFile(path.join(eduOutDir, `${logo.out}.jpg`));
  }
}

async function createSocialCoverAndFavicon() {
  ensureDir(iconsOutDir);
  const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#08090B"/>
  <circle cx="32" cy="32" r="20" fill="none" stroke="#292C32" stroke-width="1.5"/>
  <circle cx="32" cy="32" r="10" fill="none" stroke="#ADCFE3" stroke-width="1.5" stroke-dasharray="3 4"/>
  <circle cx="32" cy="32" r="3.5" fill="#FF6333"/>
</svg>`;
  fs.writeFileSync(path.join(iconsOutDir, 'favicon.svg'), faviconSvg, 'utf8');

  const closingSrc = path.join(portraitsOutDir, 'portrait-closing-960.jpg');
  const ogDir = path.join(rootDir, 'assets', 'images');
  ensureDir(ogDir);

  if (fs.existsSync(closingSrc)) {
    const portraitTile = await sharp(closingSrc)
      .resize(520, 630, { fit: 'cover', position: 'top' })
      .toBuffer();

    const textOverlay = Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="fade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#08090B" stop-opacity="1"/>
          <stop offset="55%" stop-color="#08090B" stop-opacity="0.92"/>
          <stop offset="100%" stop-color="#08090B" stop-opacity="0.15"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="630" fill="url(#fade)"/>
      <rect x="64" y="64" width="12" height="12" rx="6" fill="#FF6333"/>
      <text x="92" y="75" fill="#B0B3B8" font-family="sans-serif" font-size="18" letter-spacing="4">BEYOND THE DATA — HUMAN. DATA. INTELLIGENCE.</text>
      <text x="64" y="290" fill="#F1F0EB" font-family="sans-serif" font-weight="700" font-size="84">Ezhaar Shariff</text>
      <text x="64" y="360" fill="#ADCFE3" font-family="sans-serif" font-size="28">Data Analyst · Full-Stack Developer · AI/ML Practitioner</text>
      <line x1="64" y1="430" x2="620" y2="430" stroke="#292C32" stroke-width="1"/>
      <text x="64" y="485" fill="#B0B3B8" font-family="monospace" font-size="20">MCA Data Science (AI/ML) · Bangalore, India</text>
    </svg>`);

    await sharp({
      create: {
        width: 1200,
        height: 630,
        channels: 3,
        background: { r: 8, g: 9, b: 11 }
      }
    })
      .composite([
        { input: portraitTile, left: 680, top: 0 },
        { input: textOverlay, left: 0, top: 0 }
      ])
      .jpeg({ quality: 88, mozjpeg: true })
      .toFile(path.join(ogDir, 'og-cover.jpg'));
  }
}

async function run() {
  await stageSourcePortraits();
  await optimizePortraits();
  await optimizeEducationLogos();
  await createSocialCoverAndFavicon();
  console.log('Responsive portrait optimization complete.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
