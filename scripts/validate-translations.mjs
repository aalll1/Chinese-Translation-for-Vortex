import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const zhDir = path.join(root, 'zh');
const vortexDir = process.argv[2] ? path.resolve(process.argv[2]) : undefined;
const errors = [];
const warnings = [];

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
}

function placeholders(value) {
  if (typeof value !== 'string') return [];
  return [...value.matchAll(/{{\s*([^{}]+?)\s*}}/g)].map((match) => match[1].trim()).sort();
}

function sameMembers(left, right) {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function missingMembers(expected, actual) {
  return [...new Set(expected)].filter((value) => !actual.includes(value));
}

function walk(value, callback, segments = []) {
  for (const [key, child] of Object.entries(value)) {
    const next = [...segments, key];
    if (child && typeof child === 'object' && !Array.isArray(child)) walk(child, callback, next);
    else callback(next, child);
  }
}

function lookup(value, segments) {
  return segments.reduce((current, segment) => current?.[segment], value);
}

const zhFiles = fs.readdirSync(zhDir).filter((file) => file.endsWith('.json')).sort();
const translations = new Map();

for (const file of zhFiles) {
  const fullPath = path.join(zhDir, file);
  let json;
  try {
    json = readJson(fullPath);
  } catch (error) {
    errors.push(`${file}: JSON 无效（${error.message}）`);
    continue;
  }
  translations.set(file, json);
  walk(json, (segments, value) => {
    if (typeof value !== 'string') {
      errors.push(`${file}: ${segments.join('.')} 的值不是字符串`);
      return;
    }
    if (value.trim().length === 0) warnings.push(`${file}: ${segments.join('.')} 的译文为空`);
    const sourceKey = segments.at(-1);
    const expected = placeholders(sourceKey).filter((name) => name !== 'count');
    const actual = placeholders(value);
    const missing = missingMembers(expected, actual);
    if (missing.length > 0) {
      errors.push(`${file}: ${segments.join('.')} 缺少占位符（${missing.join(', ')}）`);
    }
  });
}

if (vortexDir) {
  const enDir = path.join(vortexDir, 'resources', 'locales', 'en');
  if (!fs.existsSync(enDir)) {
    errors.push(`找不到 Vortex 英文资源目录：${enDir}`);
  } else {
    for (const file of fs.readdirSync(enDir).filter((name) => name.endsWith('.json')).sort()) {
      const source = readJson(path.join(enDir, file));
      const sourceEntries = [];
      walk(source, (segments, value) => {
        if (segments[0] !== '_comment') sourceEntries.push([segments, value]);
      });
      if (sourceEntries.length === 0) continue;
      const translated = translations.get(file);
      if (!translated) {
        errors.push(`${file}: 缺少对应的中文命名空间文件`);
        continue;
      }
      for (const [segments, sourceValue] of sourceEntries) {
        const translatedValue = lookup(translated, segments);
        if (typeof translatedValue !== 'string') {
          errors.push(`${file}: 缺少 ${segments.join('.')}`);
          continue;
        }
        const expected = placeholders(sourceValue);
        const actual = placeholders(translatedValue);
        const missing = missingMembers(expected, actual);
        if (missing.length > 0) {
          errors.push(`${file}: ${segments.join('.')} 缺少占位符（${missing.join(', ')}）`);
        }
      }
    }
  }
}

for (const warning of warnings) console.warn(`警告：${warning}`);
for (const error of errors) console.error(`错误：${error}`);

if (errors.length > 0) {
  console.error(`\n校验失败：${errors.length} 个错误，${warnings.length} 个警告。`);
  process.exitCode = 1;
} else {
  console.log(`校验通过：${zhFiles.length} 个 JSON 文件，${warnings.length} 个警告。`);
}
