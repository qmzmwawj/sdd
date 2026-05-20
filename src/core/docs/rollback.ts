import path from 'node:path';
import fg from 'fast-glob';
import { FileSystemUtils } from '../../utils/file-system.js';

export interface RollbackRenewResult {
  filePath: string;
  markerId: number;
  restoredCharacters: number;
  removedCharacters: number;
}

export interface RollbackDocsInput {
  projectRoot: string;
}

interface MarkerBlock {
  id: number;
  type: 'backup' | 'update';
  start: number;
  end: number;
  content: string;
}

const BACKUP_BLOCK_PATTERN = /^===#(\d+) backup start ===\r?\n([\s\S]*?)^===backup end===\r?\n?/gm;
const UPDATE_BLOCK_PATTERN = /^===#(\d+) update start ===\r?\n([\s\S]*?)^===update end===\r?\n?/gm;

export async function rollbackLatestRenewInFile(filePath: string): Promise<RollbackRenewResult> {
  const absolutePath = path.resolve(filePath);
  const content = await FileSystemUtils.readFile(absolutePath);
  const nextContent = rollbackLatestRenewContent(content, absolutePath);

  await FileSystemUtils.writeFile(absolutePath, nextContent.content);

  return {
    filePath: absolutePath,
    markerId: nextContent.markerId,
    restoredCharacters: nextContent.restoredCharacters,
    removedCharacters: nextContent.removedCharacters,
  };
}

export async function rollbackRenewMarkersInDocs(
  input: RollbackDocsInput
): Promise<RollbackRenewResult[]> {
  const projectRoot = path.resolve(input.projectRoot);
  const files = await fg('docs/**/*.md', {
    cwd: projectRoot,
    absolute: true,
    onlyFiles: true,
  });
  const results: RollbackRenewResult[] = [];

  for (const file of files) {
    const content = await FileSystemUtils.readFile(file);
    if (!hasPairedRenewMarkers(content)) {
      continue;
    }

    results.push(await rollbackLatestRenewInFile(file));
  }

  return results;
}

export function rollbackLatestRenewContent(
  content: string,
  filePath = 'document'
): { content: string; markerId: number; restoredCharacters: number; removedCharacters: number } {
  const backups = readMarkerBlocks(content, BACKUP_BLOCK_PATTERN, 'backup');
  const updates = readMarkerBlocks(content, UPDATE_BLOCK_PATTERN, 'update');
  const latestId = findLatestRollbackId(backups, updates, filePath);
  const backup = findSingleBlock(backups, latestId, 'backup', filePath);
  const update = findSingleBlock(updates, latestId, 'update', filePath);

  const operations = [
    { start: update.start, end: update.end, replacement: '' },
    { start: backup.start, end: backup.end, replacement: backup.content },
  ].sort((left, right) => right.start - left.start);

  let nextContent = content;
  for (const operation of operations) {
    nextContent =
      nextContent.slice(0, operation.start) +
      operation.replacement +
      nextContent.slice(operation.end);
  }

  return {
    content: nextContent,
    markerId: latestId,
    restoredCharacters: backup.content.length,
    removedCharacters: update.content.length,
  };
}

function readMarkerBlocks(
  content: string,
  pattern: RegExp,
  type: MarkerBlock['type']
): MarkerBlock[] {
  const blocks: MarkerBlock[] = [];

  for (const match of content.matchAll(pattern)) {
    const [fullMatch, rawId, blockContent] = match;
    if (match.index === undefined) {
      continue;
    }

    blocks.push({
      id: Number(rawId),
      type,
      start: match.index,
      end: match.index + fullMatch.length,
      content: blockContent,
    });
  }

  return blocks;
}

function findLatestRollbackId(
  backups: MarkerBlock[],
  updates: MarkerBlock[],
  filePath: string
): number {
  const backupIds = new Set(backups.map((block) => block.id));
  const updateIds = new Set(updates.map((block) => block.id));
  const pairedIds = [...backupIds].filter((id) => updateIds.has(id));

  if (pairedIds.length === 0) {
    throw new Error(`No paired backup/update renew markers found in ${filePath}.`);
  }

  return Math.max(...pairedIds);
}

function hasPairedRenewMarkers(content: string): boolean {
  const backups = readMarkerBlocks(content, BACKUP_BLOCK_PATTERN, 'backup');
  const updates = readMarkerBlocks(content, UPDATE_BLOCK_PATTERN, 'update');
  const updateIds = new Set(updates.map((block) => block.id));

  return backups.some((block) => updateIds.has(block.id));
}

function findSingleBlock(
  blocks: MarkerBlock[],
  markerId: number,
  type: MarkerBlock['type'],
  filePath: string
): MarkerBlock {
  const matches = blocks.filter((block) => block.id === markerId);
  if (matches.length !== 1) {
    throw new Error(
      `Expected exactly one ${type} marker #${markerId} in ${filePath}, found ${matches.length}.`
    );
  }

  return matches[0];
}
