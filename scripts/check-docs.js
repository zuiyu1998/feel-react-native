#!/usr/bin/env node
/**
 * 文档状态与链接校验。
 *
 * 规则（见 docs/README.md#文档状态）：
 * 1. docs/ 下（含 design/、engineering/ 等子目录）每份 .md 必须在开头 12 行内声明
 *    「状态：已完成|进行中|已废除」；
 * 2. docs/README.md 的目录表格与根 README 的文档表格必须登记同一批文档，且状态与文档自身一致；
 * 3. 文档内的相对链接必须指向真实存在的文件。
 *
 * 用法：npm run docs:check
 */
const { existsSync, readdirSync, readFileSync, statSync } = require('node:fs');
const { dirname, join, relative } = require('node:path');

const root = join(__dirname, '..');
const docsDir = join(root, 'docs');
const INDEX_FILE = 'README.md';
const STATUSES = ['已完成', '进行中', '已废除'];
const STATUS_PATTERN = /状态[：:]\s*(已完成|进行中|已废除)/;

const errors = [];
const read = file => readFileSync(file, 'utf8');
const rel = file => relative(root, file).replace(/\\/g, '/');

/** 递归收集目录下的 .md，返回相对 base 的 posix 路径。 */
function collectMd(dir, base = dir) {
  const result = [];

  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      result.push(...collectMd(full, base));
      continue;
    }
    if (entry.endsWith('.md')) {
      result.push(relative(base, full).replace(/\\/g, '/'));
    }
  }

  return result;
}

/** 读取文档开头声明的状态，未声明返回 null。 */
function readStatus(file) {
  const head = read(file).split('\n').slice(0, 12).join('\n');
  const match = head.match(STATUS_PATTERN);
  return match ? match[1] : null;
}

/**
 * 校验一份索引表格：每个文档恰好一行、带状态列、状态与文档自身一致。
 * @param {string} label 报错时使用的表格名称
 * @param {string} tableFile 表格文件路径
 * @param {string} prefix 表格中链接相对于表格文件的路径前缀（docs/ 下为空，根 README 为 docs/）
 */
function checkTable(label, tableFile, prefix) {
  const content = read(tableFile);
  const lines = content.split('\n');

  for (const file of docFiles) {
    const link = `](${prefix}${file})`;
    const row = lines.find(
      line => line.trimStart().startsWith('|') && line.includes(link),
    );

    if (!row) {
      errors.push(`${label} 未登记 docs/${file}`);
      continue;
    }

    const cells = row
      .split('|')
      .map(cell => cell.trim())
      .filter(cell => cell.length > 0);
    const statusCell = cells.find(cell => STATUSES.includes(cell));

    if (!statusCell) {
      errors.push(
        `${label} 中 docs/${file} 缺少状态列（应为 已完成 / 进行中 / 已废除）`,
      );
      continue;
    }

    const declared = readStatus(join(docsDir, file));
    if (declared && statusCell !== declared) {
      errors.push(
        `状态不一致：docs/${file} 声明「${declared}」，${label} 登记为「${statusCell}」`,
      );
    }
  }

  // 反向检查：表格里登记的文件必须存在
  const tableDir = dirname(tableFile);
  for (const match of content.matchAll(/\]\(([^)#\s]+\.md)\)/g)) {
    const target = match[1];
    if (/^https?:/.test(target)) {
      continue;
    }
    if (!existsSync(join(tableDir, target))) {
      errors.push(`${label} 引用了不存在的文件：${target}`);
    }
  }
}

/** 校验所有文档内的相对链接（含根 README）是否指向真实文件。 */
function checkLinks() {
  const files = [
    join(root, 'README.md'),
    ...collectMd(docsDir).map(file => join(docsDir, file)),
  ];

  for (const file of files) {
    const content = read(file);
    const baseDir = dirname(file);

    for (const match of content.matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = match[1];
      if (/^(https?:|mailto:|#)/.test(target)) {
        continue;
      }
      const rawPath = target.split('#')[0];
      if (!rawPath) {
        continue;
      }
      if (!existsSync(join(baseDir, rawPath))) {
        errors.push(`${rel(file)} 的链接指向不存在的文件：${target}`);
      }
    }
  }
}

const docFiles = collectMd(docsDir).filter(file => file !== INDEX_FILE);
const counts = Object.fromEntries(STATUSES.map(status => [status, 0]));

for (const file of docFiles) {
  const status = readStatus(join(docsDir, file));
  if (!status) {
    errors.push(
      `docs/${file} 缺少状态声明，应在开头写「状态：已完成 / 进行中 / 已废除」`,
    );
    continue;
  }
  counts[status] += 1;
}

const indexStatus = readStatus(join(docsDir, INDEX_FILE));
if (!indexStatus) {
  errors.push(`docs/${INDEX_FILE} 缺少状态声明`);
}

checkTable(`docs/${INDEX_FILE} 目录`, join(docsDir, INDEX_FILE), '');
checkTable('根 README 文档表格', join(root, 'README.md'), 'docs/');
checkLinks();

if (errors.length > 0) {
  console.error(`✗ 文档校验失败（${errors.length} 处问题）：\n`);
  for (const error of errors) {
    console.error(`  - ${error}`);
  }
  console.error('\n规则见 docs/README.md#文档状态');
  process.exit(1);
}

const summary = STATUSES.map(status => `${status} ${counts[status]}`).join('，');
console.log(`✓ 文档校验通过：共 ${docFiles.length} 份文档，${summary}；索引状态：${indexStatus}`);
console.log('  状态、索引登记与文档内链接均一致；只有「已完成」的文档可作为实现依据。');
