import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const FOLDER_ID = '1LjapVQKnUB-0JIVU5a_ORQWqjredVv9s';
const OUT_PATH = path.resolve('public/cv/Mohamed-Ellakany-CV.pdf');

// Fetch newest PDF inside the user's "Software Engineer" Google Drive folder
const raw = execFileSync('gdrive', ['readonly', 'ls', FOLDER_ID, '--json', '--max', '10'], {
  encoding: 'utf8'
});
const items = JSON.parse(raw);
const files = Array.isArray(items) ? items : items.files || [];
const pdfs = files
  .filter((f) => f.mimeType === 'application/pdf' || f.name?.toLowerCase().endsWith('.pdf'))
  .sort((a, b) => new Date(b.modifiedTime || 0) - new Date(a.modifiedTime || 0));

if (pdfs.length === 0) {
  throw new Error(`No PDF found in Google Drive folder ${FOLDER_ID}`);
}

const latest = pdfs[0];
fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
execFileSync('gdrive', ['readonly', 'download', latest.id, '--out', OUT_PATH], {
  stdio: 'inherit'
});
console.log(`Synced latest CV: ${latest.name} (${latest.id}) -> ${OUT_PATH}`);
