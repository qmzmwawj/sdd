import path from 'node:path';
import { FileSystemUtils } from '../../utils/file-system.js';

const VERSION_PATTERN = /^v(\d+)$/i;

export interface SupervisorDocument {
  version: string;
  path: string;
  content: string;
}

export function getSupervisorPath(projectRoot: string, version: string): string {
  return path.join(projectRoot, 'docs', 'supervisor', version, `prompt_${version}.md`);
}

export async function resolveLatestVersion(projectRoot: string): Promise<string> {
  const supervisorDir = path.join(projectRoot, 'docs', 'supervisor');
  const dirs = await FileSystemUtils.listDirectories(supervisorDir);
  const versions: number[] = [];

  for (const dir of dirs) {
    const match = dir.match(VERSION_PATTERN);
    if (!match) {
      continue;
    }

    const version = `v${Number(match[1])}`;
    if (await FileSystemUtils.fileExists(getSupervisorPath(projectRoot, version))) {
      versions.push(Number(match[1]));
    }
  }

  versions.sort((a, b) => b - a);

  return versions.length > 0 ? `v${versions[0]}` : 'v1';
}

export async function resolveNextVersion(projectRoot: string): Promise<string> {
  const latest = await resolveLatestVersion(projectRoot);
  const match = latest.match(VERSION_PATTERN);
  if (!match) {
    return 'v1';
  }
  return `v${Number(match[1]) + 1}`;
}

export async function readSupervisorDocument(
  projectRoot: string,
  requestedVersion?: string
): Promise<SupervisorDocument> {
  const version = requestedVersion ?? await resolveLatestVersion(projectRoot);
  const supervisorPath = getSupervisorPath(projectRoot, version);

  if (!(await FileSystemUtils.fileExists(supervisorPath))) {
    throw new Error(
      `Supervisor document not found: ${supervisorPath}. Run /init supervisor or sdd supervisor init first.`
    );
  }

  return {
    version,
    path: supervisorPath,
    content: await FileSystemUtils.readFile(supervisorPath),
  };
}
