export interface Story {
  no: string;
  title: string;
  description?: string;
  dependsOn: string[];
}

const STORY_HEADING = /(?:^|\n)#{2,5}\s*(?:Story|故事)\s*([0-9.]+)[:：\s-]*(.+)/gi;
const DEPENDS_ON = /(?:依赖|depends?\s*on)[:：]\s*([0-9.,，\s]+)/i;

export function parseStoryList(markdown: string): Story[] {
  const stories: Story[] = [];
  const matches = Array.from(markdown.matchAll(STORY_HEADING));

  for (let i = 0; i < matches.length; i += 1) {
    const match = matches[i];
    const next = matches[i + 1];
    const start = match.index ?? 0;
    const end = next?.index ?? markdown.length;
    const block = markdown.slice(start, end);
    const dependsMatch = block.match(DEPENDS_ON);
    const dependsOn = dependsMatch?.[1]
      ?.split(/[,\s，]+/)
      .map((item) => item.trim())
      .filter(Boolean) ?? [];

    stories.push({
      no: match[1],
      title: match[2].trim(),
      description: block.trim(),
      dependsOn,
    });
  }

  return stories;
}

export function hasStoryList(markdown: string): boolean {
  return parseStoryList(markdown).length > 0;
}
