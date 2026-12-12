import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLOSE = '<' + '/script>';

function threePath() {
  const candidates = [
    path.join(root, 'node_modules', 'three', 'build', 'three.min.js'),
    path.join(root, 'tools', 'node_modules', 'three', 'build', 'three.min.js'),
  ];
  for (const file of candidates) {
    if (fs.existsSync(file)) return file;
  }
  throw new Error(
    'three.min.js が見つかりません。リポジトリ直下で `npm install three@0.160.0` してから再実行してください。\n' +
    candidates.join('\n')
  );
}

const three = fs.readFileSync(threePath(), 'utf8').split(CLOSE).join('<\\/script>');
const css = fs.readFileSync(path.join(root, 'src', 'style.css'), 'utf8');
const body = fs.readFileSync(path.join(root, 'src', 'body.html'), 'utf8');
const js = ['app1.js', 'app2.js', 'app3.js', 'app4.js']
  .map((file) => fs.readFileSync(path.join(root, 'src', file), 'utf8'))
  .join('\n');
fs.writeFileSync(path.join(root, 'src', 'app.all.js'), js);
const html = '<!DOCTYPE html>\n<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><title>車の死角（しかく）たいけん</title>\n<link rel="icon" href="data:,"><style>' + css + '</style></head><body>\n' + body + '\n<script>var __w=console.warn;console.warn=function(){};' + CLOSE + '\n<script>/* three.js r160 (MIT License) */\n' + three + CLOSE + '\n<script>console.warn=__w;' + CLOSE + '\n<script>\n' + js + '\n' + CLOSE + '</body></html>\n';
fs.writeFileSync(path.join(root, 'index.html'), html);
console.log('built', html.length);
