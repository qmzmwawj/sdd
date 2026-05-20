import path from 'node:path';
import * as fs from 'node:fs/promises';
import { MEMORY_DIRS } from '../config.js';
import { FileSystemUtils } from '../../utils/file-system.js';
const MAX_DATED_MEMORY_FILES = 10;
const MAX_HISTORY_ENTRIES = 10000;
const HISTORY_FILE_NAME = 'all.md';
const HISTORY_ENTRY_MARKER = '<!-- sdd-history-entry -->';
function dateKey(date = new Date()) {
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `${yyyy}${mm}${dd}`;
}
export function getMemoryDir(projectRoot, kind) {
    return path.join(projectRoot, 'memory', kind);
}
export async function ensureMemoryDirs(projectRoot) {
    await migrateReclaimDirectory(projectRoot);
    for (const dir of MEMORY_DIRS) {
        await FileSystemUtils.createDirectory(getMemoryDir(projectRoot, dir));
    }
}
export async function recordHistory(projectRoot, config, instruction) {
    await recordConversation(projectRoot, config, {
        instruction,
        response: '',
    });
}
export async function recordConversation(projectRoot, config, record) {
    await ensureMemoryDirs(projectRoot);
    const filePath = path.join(getMemoryDir(projectRoot, 'history'), HISTORY_FILE_NAME);
    const entry = renderHistoryEntry(config.username, record.instruction, record.response, record.executedAt ?? new Date());
    const content = await readOptionalFile(filePath);
    await FileSystemUtils.writeFile(filePath, trimHistoryEntries(`${content}${entry}`));
}
export async function recordConfirmSummary(projectRoot, config, summary) {
    if (!config.memory) {
        return;
    }
    await recordDatedSummary(projectRoot, 'confirm', config.username, summary);
}
export async function recordReclaimSummary(projectRoot, config, summary) {
    if (!config.memory) {
        return;
    }
    await recordDatedSummary(projectRoot, 'reclaim', config.username, summary);
}
async function readMemoryKind(projectRoot, kind) {
    const dir = getMemoryDir(projectRoot, kind);
    const files = await listDatedMemoryFiles(dir);
    const lines = [];
    for (const file of files) {
        const content = await FileSystemUtils.readFile(path.join(dir, file));
        lines.push(...content
            .split('\n')
            .map((line) => line.trim())
            .filter((line) => line.length > 0));
    }
    return lines;
}
export async function loadMemoryContext(projectRoot) {
    await ensureMemoryDirs(projectRoot);
    return {
        confirmedRules: await readMemoryKind(projectRoot, 'confirm'),
        reclaimedRules: await readMemoryKind(projectRoot, 'reclaim'),
    };
}
async function recordDatedSummary(projectRoot, kind, username, summary) {
    await ensureMemoryDirs(projectRoot);
    const dir = getMemoryDir(projectRoot, kind);
    const filePath = path.join(dir, `${dateKey()}.md`);
    await FileSystemUtils.appendFile(filePath, `- ${new Date().toISOString()}：${username}：${summary}\n`);
    await pruneDatedMemoryFiles(dir);
}
async function migrateReclaimDirectory(projectRoot) {
    const memoryRoot = path.join(projectRoot, 'memory');
    const oldDir = path.join(memoryRoot, 'relaim');
    const newDir = path.join(memoryRoot, 'reclaim');
    if (!(await FileSystemUtils.directoryExists(oldDir))) {
        return;
    }
    if (!(await FileSystemUtils.directoryExists(newDir))) {
        await fs.rename(oldDir, newDir);
        return;
    }
    const oldEntries = await fs.readdir(oldDir, { withFileTypes: true });
    for (const entry of oldEntries) {
        if (!entry.isFile()) {
            continue;
        }
        const oldPath = path.join(oldDir, entry.name);
        const newPath = path.join(newDir, entry.name);
        const oldContent = await FileSystemUtils.readFile(oldPath);
        if (await FileSystemUtils.fileExists(newPath)) {
            await FileSystemUtils.appendFile(newPath, oldContent);
        }
        else {
            await FileSystemUtils.writeFile(newPath, oldContent);
        }
    }
    await fs.rm(oldDir, { recursive: true, force: true });
}
async function listDatedMemoryFiles(dir) {
    try {
        const entries = await fs.readdir(dir, { withFileTypes: true });
        return entries
            .filter((entry) => entry.isFile() && /^\d{8}\.md$/.test(entry.name))
            .map((entry) => entry.name)
            .sort()
            .slice(-MAX_DATED_MEMORY_FILES);
    }
    catch {
        return [];
    }
}
async function pruneDatedMemoryFiles(dir) {
    const files = await listDatedMemoryFiles(dir);
    const keep = new Set(files);
    const entries = await fs.readdir(dir, { withFileTypes: true });
    await Promise.all(entries
        .filter((entry) => entry.isFile() && /^\d{8}\.md$/.test(entry.name) && !keep.has(entry.name))
        .map((entry) => fs.rm(path.join(dir, entry.name), { force: true })));
}
async function readOptionalFile(filePath) {
    if (!(await FileSystemUtils.fileExists(filePath))) {
        return '';
    }
    return FileSystemUtils.readFile(filePath);
}
function renderHistoryEntry(username, instruction, response, executedAt) {
    return [
        HISTORY_ENTRY_MARKER,
        `日期：${executedAt.toISOString()}：执行人：${username}：指令：${oneLine(instruction)}`,
        '用户指令原文：',
        instruction,
        'AI响应原文：',
        response,
        '',
    ].join('\n');
}
function oneLine(content) {
    return content.replace(/\s+/g, ' ').trim();
}
function trimHistoryEntries(content) {
    const parts = content
        .split(HISTORY_ENTRY_MARKER)
        .map((entry) => entry.trim())
        .filter(Boolean);
    return parts
        .slice(-MAX_HISTORY_ENTRIES)
        .map((entry) => `${HISTORY_ENTRY_MARKER}\n${entry}`)
        .join('\n\n')
        .concat('\n');
}
//# sourceMappingURL=index.js.map