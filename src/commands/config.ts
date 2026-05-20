import { updateSddConfig, type SddConfig } from '../core/project-config.js';
import { ensureMemoryDirs } from '../core/memory/index.js';

export interface ConfigCommandOptions {
  username?: string;
  memory?: boolean;
  debug?: boolean;
  backendTech?: string;
  frontendTech?: string;
}

export async function runConfigCommand(
  projectRoot: string,
  options: ConfigCommandOptions
): Promise<SddConfig> {
  const updates: Partial<SddConfig> = {};

  if (options.username !== undefined) updates.username = options.username;
  if (options.memory !== undefined) updates.memory = options.memory;
  if (options.debug !== undefined) updates.debug = options.debug;
  if (options.backendTech !== undefined) updates.backendTech = options.backendTech;
  if (options.frontendTech !== undefined) updates.frontendTech = options.frontendTech;

  const config = await updateSddConfig(projectRoot, updates);
  await ensureMemoryDirs(projectRoot);
  return config;
}
