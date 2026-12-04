import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const SAFE_DIR_NAME = /^[a-zA-Z0-9_-]+$/;
const RESERVED_DIRS = new Set([
  'node_modules',
  'src',
  'card',
  'dist',
  'build',
  'public',
  'assets',
]);

const PREVIEW_FILENAMES = [
  'preview.jpg',
  'preview.jpeg',
  'preview.png',
  'preview.webp',
  'cover.jpg',
  'cover.png',
  'thumbnail.jpg',
  'thumbnail.png',
];

const CURATED_METADATA = {
  'birthday-en': {
    order: 1,
    category: 'birthday',
    occasionEn: 'Birthday',
    occasionKo: '생일',
    languageLabel: 'English',
    titleEn: 'Aurora Glass — Birthday Card',
    titleKo: '오로라 글래스 영문 생일카드',
    descEn:
      'Floating frosted glass card over a live watercolor aurora canvas with 3D tilt, celestial particles, and shareable QR gift details.',
    descKo:
      '동적 수채화 오로라 캔버스 위에 떠 있는 프로스티드 글래스 영문 생일카드입니다. 3D 틸트, 빛 입자, QR 공유 기능을 담았습니다.',
    image: 'src/assets/images/card_birthday_en_1796359465249.jpg',
    imageAlt:
      'Frosted glass birthday card over a pastel lavender and sky-blue watercolor aurora backdrop',
    fallbackGradient:
      'linear-gradient(135deg, #ede9fe 0%, #fce7f3 50%, #e0f2fe 100%)',
    fallbackTone: '#4c1d95',
  },
  birthkr: {
    order: 2,
    category: 'birthday',
    occasionEn: 'Birthday',
    occasionKo: '생일',
    languageLabel: '한국어',
    titleEn: 'Ethereal Aurora — Korean Edition',
    titleKo: '수채화 오로라 유리 생일카드',
    descEn:
      'Korean editorial frosted glass birthday card pairing Noto Serif KR typography with cold-press watercolor paper grain and soft light trails.',
    descKo:
      '수채화 오로라와 차분한 한글 세리프 타이포그래피가 어우러진 유리 질감의 한국어 생일카드입니다.',
    image: 'src/assets/images/card_birthday_kr_1796359465173.jpg',
    imageAlt:
      'Iridescent frosted glass Korean birthday card resting above a pastel periwinkle and peach watercolor wash',
    fallbackGradient:
      'linear-gradient(135deg, #e0e7ff 0%, #ffedd5 52%, #f3e8ff 100%)',
    fallbackTone: '#3730a3',
  },
  'christmas-coupon': {
    order: 3,
    category: 'christmas',
    occasionEn: 'Christmas',
    occasionKo: '크리스마스',
    languageLabel: '한국어 / EN',
    titleEn: 'Winter Special Envelope & Coupon',
    titleKo: '크리스마스 벨벳 봉투 & 스페셜 쿠폰',
    descEn:
      'Crimson velvet envelope opening to reveal a winter holiday letter, interactive gift coupon with QR export, falling snow, and music box audio.',
    descKo:
      '크림슨 벨벳 봉투를 열면 겨울 편지와 QR 선물 쿠폰, 눈꽃 애니메이션, 오르골 사운드가 펼쳐지는 크리스마스 카드입니다.',
    image: 'src/assets/images/card_christmas_coupon_1796359465556.jpg',
    imageAlt:
      'Crimson velvet Christmas envelope sealed with gold wax on an emerald pine background',
    fallbackGradient:
      'linear-gradient(135deg, #0f2922 0%, #5c1623 55%, #09171e 100%)',
    fallbackTone: '#f3e5ab',
  },
  'christmas-popup': {
    order: 4,
    category: 'christmas',
    occasionEn: 'Christmas',
    occasionKo: '크리스마스',
    languageLabel: '한국어',
    titleEn: '2.5D Fairy-Tale Christmas Popup',
    titleKo: '동화풍 2.5D 크리스마스 팝업카드',
    descEn:
      'Interactive folding 2.5D paper-craft scene with layered snowdrifts, switchable atmospheric themes, gold foil accents, and custom message editing.',
    descKo:
      '입체적으로 펼쳐지는 2.5D 종이 공예 팝업카드입니다. 테마 전환, 겹겹이 쌓인 눈더미, 메시지 편집 기능을 지원합니다.',
    image: 'src/assets/images/card_christmas_popup_1796359464413.jpg',
    imageAlt:
      'Opened 2.5D pastel paper-craft Christmas pop-up card with snowy hills and gold foil stars',
    fallbackGradient:
      'linear-gradient(135deg, #fdfaf6 0%, #f9eaf2 50%, #dce7f7 100%)',
    fallbackTone: '#8f6324',
  },
};

const FALLBACK_PALETTES = [
  {
    gradient: 'linear-gradient(135deg, #f5f3ff 0%, #e0f2fe 52%, #fef3c7 100%)',
    tone: '#312e81',
  },
  {
    gradient: 'linear-gradient(135deg, #fef2f2 0%, #fce7f3 50%, #f3e8ff 100%)',
    tone: '#881337',
  },
  {
    gradient: 'linear-gradient(135deg, #ecfdf5 0%, #e0f2fe 55%, #f4f4f5 100%)',
    tone: '#065f46',
  },
  {
    gradient: 'linear-gradient(135deg, #fffbeb 0%, #ffedd5 50%, #fef2f2 100%)',
    tone: '#92400e',
  },
];

app.disable('x-powered-by');

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
});

const staticHtmlOptions = {
  dotfiles: 'deny',
  index: 'index.html',
  redirect: true,
  setHeaders(res, filePath) {
    if (filePath.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-cache');
    } else {
      res.setHeader('Cache-Control', 'public, max-age=3600');
    }
  },
};

function decodeBasicEntities(input) {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function formatSlugToTitle(slug) {
  return slug
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function inferCategory(dirName, titleText) {
  const combined = `${dirName} ${titleText}`.toLowerCase();
  if (/(birth|생일)/i.test(combined)) {
    return { category: 'birthday', occasionEn: 'Birthday', occasionKo: '생일' };
  }
  if (/(christmas|xmas|winter|크리스마스|성탄)/i.test(combined)) {
    return {
      category: 'christmas',
      occasionEn: 'Christmas',
      occasionKo: '크리스마스',
    };
  }
  return { category: 'other', occasionEn: 'Special', occasionKo: '스페셜' };
}

function inferLanguageLabel(langAttr, titleText) {
  const lang = (langAttr || '').toLowerCase();
  const hasKorean = /[가-힣]/.test(titleText);
  const hasLatin = /[a-zA-Z]/.test(titleText);
  if (lang.startsWith('ko') && hasLatin && hasKorean) return '한국어 / EN';
  if (lang.startsWith('ko') || hasKorean) return '한국어';
  if (lang.startsWith('en') || hasLatin) return 'English';
  return 'Interactive';
}

function pickPalette(dirName) {
  let hash = 0;
  for (let i = 0; i < dirName.length; i += 1) {
    hash = (hash * 31 + dirName.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_PALETTES[hash % FALLBACK_PALETTES.length];
}

function resolveSafeCardDir(dirName) {
  if (!SAFE_DIR_NAME.test(dirName) || RESERVED_DIRS.has(dirName)) {
    return null;
  }
  const resolvedDir = path.resolve(__dirname, dirName);
  if (!resolvedDir.startsWith(__dirname + path.sep)) {
    return null;
  }
  return resolvedDir;
}

async function isValidCardDirectory(dirName) {
  const resolvedDir = resolveSafeCardDir(dirName);
  if (!resolvedDir) return null;

  try {
    const dirStat = await fs.lstat(resolvedDir);
    if (!dirStat.isDirectory() || dirStat.isSymbolicLink()) {
      return null;
    }
    const indexPath = path.resolve(resolvedDir, 'index.html');
    if (!indexPath.startsWith(resolvedDir + path.sep)) {
      return null;
    }
    const indexStat = await fs.lstat(indexPath);
    if (!indexStat.isFile() || indexStat.isSymbolicLink()) {
      return null;
    }
    return { resolvedDir, indexPath };
  } catch {
    return null;
  }
}

async function readHeadSnippet(filePath) {
  const handle = await fs.open(filePath, 'r');
  try {
    const buffer = Buffer.alloc(16384);
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
    return buffer.toString('utf8', 0, bytesRead);
  } finally {
    await handle.close();
  }
}

async function findLocalPreviewImage(dirName, resolvedDir) {
  for (const filename of PREVIEW_FILENAMES) {
    const candidate = path.resolve(resolvedDir, filename);
    if (!candidate.startsWith(resolvedDir + path.sep)) continue;
    try {
      const stat = await fs.lstat(candidate);
      if (stat.isFile() && !stat.isSymbolicLink()) {
        return `${dirName}/${filename}`;
      }
    } catch {
      // Ignore missing candidates
    }
  }
  return '';
}

async function readOptionalCardJson(resolvedDir) {
  const jsonPath = path.resolve(resolvedDir, 'card.json');
  if (!jsonPath.startsWith(resolvedDir + path.sep)) return null;
  try {
    const stat = await fs.lstat(jsonPath);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 16384) {
      return null;
    }
    const raw = await fs.readFile(jsonPath, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

async function inspectCardDirectory(dirName) {
  const valid = await isValidCardDirectory(dirName);
  if (!valid) return null;

  const curated = CURATED_METADATA[dirName];
  if (curated) {
    return {
      id: dirName,
      order: curated.order,
      dir: dirName,
      path: `/${dirName}/`,
      category: curated.category,
      occasionEn: curated.occasionEn,
      occasionKo: curated.occasionKo,
      languageLabel: curated.languageLabel,
      titleEn: curated.titleEn,
      titleKo: curated.titleKo,
      descEn: curated.descEn,
      descKo: curated.descKo,
      image: curated.image,
      imageAlt: curated.imageAlt,
      fallbackGradient: curated.fallbackGradient,
      fallbackTone: curated.fallbackTone,
    };
  }

  const snippet = await readHeadSnippet(valid.indexPath);
  const titleMatch = snippet.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const langMatch = snippet.match(/<html[^>]*\blang=["']([^"']+)["']/i);
  const descMatch =
    snippet.match(
      /<meta[^>]*\bname=["']description["'][^>]*\bcontent=["']([^"']+)["']/i
    ) ||
    snippet.match(
      /<meta[^>]*\bcontent=["']([^"']+)["'][^>]*\bname=["']description["']/i
    );

  const extractedTitle = titleMatch
    ? decodeBasicEntities(titleMatch[1].replace(/<[^>]*>/g, ''))
    : formatSlugToTitle(dirName);
  const extractedDesc = descMatch
    ? decodeBasicEntities(descMatch[1])
    : '';

  const customMeta = await readOptionalCardJson(valid.resolvedDir);
  const inferredCat = inferCategory(dirName, extractedTitle);
  const palette = pickPalette(dirName);
  const localPreview = await findLocalPreviewImage(dirName, valid.resolvedDir);

  const safeString = (val, fallback) =>
    typeof val === 'string' && val.trim().length > 0 ? val.trim().slice(0, 240) : fallback;

  const category =
    customMeta && ['birthday', 'christmas', 'other'].includes(customMeta.category)
      ? customMeta.category
      : inferredCat.category;

  const occasionEn =
    category === 'birthday'
      ? 'Birthday'
      : category === 'christmas'
      ? 'Christmas'
      : safeString(customMeta?.occasionEn, inferredCat.occasionEn);
  const occasionKo =
    category === 'birthday'
      ? '생일'
      : category === 'christmas'
      ? '크리스마스'
      : safeString(customMeta?.occasionKo, inferredCat.occasionKo);

  const titleEn = safeString(customMeta?.titleEn, extractedTitle);
  const titleKo = safeString(customMeta?.titleKo, extractedTitle);
  const descEn = safeString(
    customMeta?.descEn,
    extractedDesc || `Interactive digital card hosted in /${dirName}/.`
  );
  const descKo = safeString(
    customMeta?.descKo,
    extractedDesc || `/${dirName}/ 디렉터리에 새로 추가된 인터랙티브 디지털 카드입니다.`
  );

  let image = localPreview;
  if (
    typeof customMeta?.image === 'string' &&
    /^[a-zA-Z0-9._/-]+$/.test(customMeta.image) &&
    !customMeta.image.includes('..')
  ) {
    image = `${dirName}/${customMeta.image.replace(/^\/+/, '')}`;
  }

  return {
    id: dirName,
    order: 100,
    dir: dirName,
    path: `/${dirName}/`,
    category,
    occasionEn,
    occasionKo,
    languageLabel: safeString(
      customMeta?.languageLabel,
      inferLanguageLabel(langMatch?.[1], extractedTitle)
    ),
    titleEn,
    titleKo,
    descEn,
    descKo,
    image,
    imageAlt: `${titleEn} preview`,
    fallbackGradient: palette.gradient,
    fallbackTone: palette.tone,
  };
}

async function discoverCards() {
  const entries = await fs.readdir(__dirname, { withFileTypes: true });
  const candidateNames = entries
    .filter(
      (entry) =>
        entry.isDirectory() &&
        !entry.isSymbolicLink() &&
        SAFE_DIR_NAME.test(entry.name) &&
        !RESERVED_DIRS.has(entry.name)
    )
    .map((entry) => entry.name);

  const inspected = await Promise.all(candidateNames.map(inspectCardDirectory));
  const cards = inspected
    .filter(Boolean)
    .sort((a, b) => a.order - b.order || a.dir.localeCompare(b.dir))
    .map((card, idx) => ({
      ...card,
      index: String(idx + 1).padStart(2, '0'),
    }));

  return cards;
}

// Live card catalog endpoint — automatically detects newly added card directories
app.get('/api/cards', async (_req, res) => {
  try {
    const cards = await discoverCards();
    res.setHeader('Cache-Control', 'no-store');
    res.json({ cards });
  } catch (error) {
    console.error('Failed to discover card directories:', error);
    res.status(500).json({ error: 'Unable to load card catalog' });
  }
});

// Serve root bilingual gallery launcher
app.get(['/', '/index.html'], (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Serve gallery inside /card/ directory
app.use('/card', express.static(path.join(__dirname, 'card'), staticHtmlOptions));

// Serve generated editorial preview images
app.use(
  '/src/assets/images',
  express.static(path.join(__dirname, 'src', 'assets', 'images'), {
    dotfiles: 'deny',
    maxAge: '1d',
  })
);

// Dynamically serve any valid card directory containing index.html
app.use('/:cardDir', async (req, res, next) => {
  const { cardDir } = req.params;
  const valid = await isValidCardDirectory(cardDir);
  if (!valid) {
    return next();
  }
  return express.static(valid.resolvedDir, staticHtmlOptions)(req, res, next);
});

// Clean 404 fallback back to the gallery
app.use((_req, res) => {
  res.status(404).type('html').send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Page Not Found — Atelier Greeting Cards</title>
  <style>
    body {
      margin: 0;
      min-height: 100dvh;
      display: grid;
      place-items: center;
      background: #fafafa;
      color: #18181b;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      padding: 24px;
    }
    main {
      max-width: 440px;
      text-align: center;
    }
    h1 {
      margin: 0 0 12px;
      font-size: 28px;
      font-weight: 600;
    }
    p {
      margin: 0 0 24px;
      color: #52525b;
      line-height: 1.6;
      font-size: 15px;
    }
    a {
      display: inline-block;
      padding: 10px 20px;
      background: #18181b;
      color: #ffffff;
      text-decoration: none;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 500;
    }
    a:hover {
      background: #27272a;
    }
  </style>
</head>
<body>
  <main>
    <h1>Page not found</h1>
    <p>요청하신 페이지를 찾을 수 없습니다. 카드 갤러리로 돌아가 원하는 카드를 선택해 주세요.</p>
    <a href="/card/">Return to Gallery / 갤러리로 돌아가기</a>
  </main>
</body>
</html>`);
});

app.listen(PORT, HOST, () => {
  console.log(`Atelier Greeting Cards server running at http://${HOST}:${PORT}`);
});
