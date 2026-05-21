import path from 'node:path';
import type { CommandContent } from '../types.js';

function escapeYamlValue(value: string): string {
  const needsQuoting = /[:\n\r#{}[\],&*!|>'"%@`]|^\s|\s$/.test(value);
  if (!needsQuoting) {
    return value;
  }

  const escaped = value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n');
  return `"${escaped}"`;
}

export function getSddCommandFilePath(toolDir: string, commandId: string): string {
  return path.join(toolDir, 'commands', `sdd-${commandId}.md`);
}

export function formatSddCommandFile(content: CommandContent): string {
  return `---
name: /sdd-${content.id}
id: sdd-${content.id}
category: ${escapeYamlValue(content.category)}
description: ${escapeYamlValue(content.description)}
---

${content.body.trim()}
`;
}
