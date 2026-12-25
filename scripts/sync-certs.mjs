import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const OPTIONAL = process.argv.includes('--optional');
try {
  execFileSync('gdrive', ['--version'], { stdio: 'ignore' });
} catch {
  if (OPTIONAL) {
    console.log('gdrive CLI not available — skipping optional certificate sync.');
    process.exit(0);
  }
  throw new Error('gdrive CLI is required to run sync:certs.');
}

const ROOT_FOLDER_ID = '1sHAngHyqfLuif4jBvVnwXmO_2X2_f7V-';
const OUT_DIR = path.resolve('public/certificates');
const DATA_PATH = path.resolve('src/data/certificatesData.json');

const FOLDER_MIME = 'application/vnd.google-apps.folder';

function gdriveJson(args) {
  const raw = execFileSync('gdrive', [...args, '--json'], { encoding: 'utf8' });
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : parsed.files || [];
}

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function cleanDisplayName(filename) {
  return filename
    .replace(/\.(pdf|png|jpe?g|webp)$/i, '')
    .replace(/[_]+/g, ' ')
    .trim();
}

function getFolderAccent(name) {
  const n = name.toLowerCase();
  if (n.includes('orange')) return '#ff7900';
  if (n.includes('alx')) return '#22c55e';
  if (n.includes('corsera') || n.includes('coursera')) return '#0056d2';
  if (n.includes('edraak')) return '#10b981';
  if (n.includes('gdsc') || n.includes('google')) return '#4285f4';
  if (n.includes('udacity')) return '#02b3e4';
  if (n.includes('iti ') || n === 'iti') return '#f43f5e';
  if (n.includes('itida')) return '#f59e0b';
  if (n.includes('routeup')) return '#6366f1';
  if (n.includes('route')) return '#38bdf8';
  if (n.includes('microsoft')) return '#0ea5e9';
  return '#a855f7';
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const topItems = gdriveJson(['readonly', 'ls', ROOT_FOLDER_ID, '--max', '100']);
const folders = topItems
  .filter((f) => f.mimeType === FOLDER_MIME)
  .sort((a, b) => a.name.localeCompare(b.name));

const manifest = {
  driveFolderUrl: `https://drive.google.com/drive/folders/${ROOT_FOLDER_ID}`,
  updatedAt: new Date().toISOString(),
  folders: []
};

for (const folder of folders) {
  const folderSlug = slugify(folder.name);
  const localFolder = path.join(OUT_DIR, folderSlug);
  fs.mkdirSync(localFolder, { recursive: true });

  const children = gdriveJson(['readonly', 'ls', folder.id, '--max', '100']);
  const certFiles = children
    .filter((f) => f.mimeType !== FOLDER_MIME)
    .sort((a, b) => a.name.localeCompare(b.name));

  const items = [];
  for (const file of certFiles) {
    const ext = path.extname(file.name) || (file.mimeType?.includes('png') ? '.png' : '.pdf');
    const safeFile = `${slugify(path.basename(file.name, ext))}${ext.toLowerCase()}`;
    const dest = path.join(localFolder, safeFile);

    if (fs.existsSync(dest) && fs.statSync(dest).size > 0) {
      console.log(`Already synced: ${folder.name} / ${file.name}`);
    } else {
      console.log(`Downloading: ${folder.name} / ${file.name}`);
      execFileSync('gdrive', ['readonly', 'download', file.id, '--out', dest], {
        stdio: 'inherit'
      });
    }

    const isImage = /\.(png|jpe?g|webp)$/i.test(ext);
    items.push({
      id: file.id,
      title: cleanDisplayName(file.name),
      fileName: file.name,
      localUrl: `./certificates/${folderSlug}/${safeFile}`,
      driveUrl: `https://drive.google.com/file/d/${file.id}/view?usp=drivesdk`,
      type: isImage ? 'image' : 'pdf'
    });
  }

  manifest.folders.push({
    id: folder.id,
    slug: folderSlug,
    name: folder.name,
    accent: getFolderAccent(folder.name),
    driveUrl: `https://drive.google.com/drive/folders/${folder.id}`,
    items
  });
}

fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
fs.writeFileSync(DATA_PATH, JSON.stringify(manifest, null, 2));
console.log(
  `Synced ${manifest.folders.length} folders (${manifest.folders.reduce((s, f) => s + f.items.length, 0)} certificates) -> ${DATA_PATH}`
);
