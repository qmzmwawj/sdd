import type { CommandContent, ToolCommandAdapter } from '../types.js';
import { formatSddCommandFile, getSddCommandFilePath } from './shared.js';

export const claudeAdapter: ToolCommandAdapter = {
  toolId: 'claude',

  getFilePath(commandId: string): string {
    return getSddCommandFilePath('.claude', commandId);
  },

  formatFile(content: CommandContent): string {
    return formatSddCommandFile(content);
  },
};
