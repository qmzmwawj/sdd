import path from 'node:path';
import { z } from 'zod';
import { DEFAULT_CONFIG } from './config.js';
import { FileSystemUtils } from '../utils/file-system.js';
import { parseFrontmatter, stringifyFrontmatter } from '../utils/markdown.js';

export const SddConfigSchema = z.object({
  username: z.string().min(1).default(DEFAULT_CONFIG.username),
  memory: z.boolean().default(DEFAULT_CONFIG.memory),
  debug: z.boolean().default(DEFAULT_CONFIG.debug),
  schema: z.string().min(1).default(DEFAULT_CONFIG.schema),
  backendTech: z.string().min(1).default(DEFAULT_CONFIG.backendTech),
  frontendTech: z.string().min(1).default(DEFAULT_CONFIG.frontendTech),
});

export type SddConfig = z.infer<typeof SddConfigSchema>;

export function getConfigPath(projectRoot: string): string {
  return path.join(projectRoot, 'config.md');
}

export async function readSddConfig(projectRoot: string): Promise<SddConfig | null> {
  const configPath = getConfigPath(projectRoot);
  if (!(await FileSystemUtils.fileExists(configPath))) {
    return null;
  }

  const content = await FileSystemUtils.readFile(configPath);
  const { data } = parseFrontmatter(content);
  const parsed = SddConfigSchema.safeParse(data);
  if (!parsed.success) {
    return SddConfigSchema.parse(DEFAULT_CONFIG);
  }

  return parsed.data;
}

export async function writeSddConfig(projectRoot: string, config: SddConfig): Promise<void> {
  const body = [
    '# SDD Config',
    '',
    '| Key | Value |',
    '| --- | --- |',
    `| username | ${config.username} |`,
    `| memory | ${config.memory} |`,
    `| debug | ${config.debug} |`,
    `| schema | ${config.schema} |`,
    `| backendTech | ${config.backendTech} |`,
    `| frontendTech | ${config.frontendTech} |`,
  ].join('\n');

  await FileSystemUtils.writeFile(
    getConfigPath(projectRoot),
    stringifyFrontmatter(config, body)
  );
}

export async function ensureSddConfig(projectRoot: string): Promise<SddConfig> {
  const current = await readSddConfig(projectRoot);
  if (current) {
    return current;
  }

  const next = SddConfigSchema.parse(DEFAULT_CONFIG);
  await writeSddConfig(projectRoot, next);
  return next;
}

export async function updateSddConfig(
  projectRoot: string,
  updates: Partial<SddConfig>
): Promise<SddConfig> {
  const current = await ensureSddConfig(projectRoot);
  const next = SddConfigSchema.parse({ ...current, ...updates });
  await writeSddConfig(projectRoot, next);
  return next;
}
