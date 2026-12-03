import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const profilePath = path.join(rootDir, 'content', 'profile.json');
const outDir = path.join(rootDir, 'assets', 'icons', 'skills');

fs.mkdirSync(outDir, { recursive: true });

function slugify(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const FALLBACK_URLS = {
  'sql': 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/azuresqldatabase/azuresqldatabase-original.svg',
  'dax-power-query': 'https://img.icons8.com/color/96/combo-chart--v1.png',
  'exploratory-data-analysis-eda': 'https://img.icons8.com/color/96/line-chart.png',
  'data-cleaning-wrangling': 'https://img.icons8.com/color/96/filter--v1.png',
  'statistical-analysis': 'https://img.icons8.com/color/96/bar-chart.png',
  'kpi-metrics-management': 'https://img.icons8.com/color/96/goal--v1.png',
  'dashboard-development': 'https://img.icons8.com/color/96/control-panel.png',
  'linear-regression': 'https://img.icons8.com/color/96/scatter-plot.png',
  'model-evaluation-mse-r': 'https://img.icons8.com/color/96/check-all.png',
  'tf-idf-cosine-similarity': 'https://img.icons8.com/color/96/genealogy.png',
  'prompt-engineering-gen-ai': 'https://img.icons8.com/color/96/bot.png',
  'relational-database-design': 'https://img.icons8.com/color/96/database.png',
  'agile-scrum': 'https://img.icons8.com/color/96/workflow.png'
};

async function fetchIcon(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' }
  });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const contentType = res.headers.get('content-type') || '';
  const buf = Buffer.from(await res.arrayBuffer());
  const ext = contentType.includes('svg') || url.endsWith('.svg') ? 'svg' : 'png';
  return { buf, ext };
}

async function run() {
  const profile = JSON.parse(fs.readFileSync(profilePath, 'utf8'));

  for (const skill of profile.skills) {
    const slug = slugify(skill.name);
    const candidates = [
      skill.icon,
      FALLBACK_URLS[slug]
    ].filter((u) => u && u.startsWith('http'));

    let saved = false;
    for (const url of candidates) {
      try {
        const { buf, ext } = await fetchIcon(url);
        const filename = `${slug}.${ext}`;
        fs.writeFileSync(path.join(outDir, filename), buf);
        skill.localIcon = `./assets/icons/skills/${filename}`;
        console.log(`Fetched ${skill.name} -> ${filename}`);
        saved = true;
        break;
      } catch (err) {
        console.warn(`Retry/miss for ${skill.name} (${url}): ${err.message}`);
      }
    }

    if (!saved && !skill.localIcon) {
      throw new Error(`Could not fetch icon for ${skill.name}`);
    }
  }

  fs.writeFileSync(profilePath, JSON.stringify(profile, null, 2) + '\n', 'utf8');
  console.log(`Saved all ${profile.skills.length} skill icons locally to assets/icons/skills/`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
