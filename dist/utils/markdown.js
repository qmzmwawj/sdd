export function parseFrontmatter(content) {
    if (!content.startsWith('---\n')) {
        return { data: {}, body: content };
    }
    const end = content.indexOf('\n---', 4);
    if (end === -1) {
        return { data: {}, body: content };
    }
    const raw = content.slice(4, end).trim();
    const body = content.slice(end + 4).replace(/^\n/, '');
    const data = {};
    for (const line of raw.split('\n')) {
        const idx = line.indexOf(':');
        if (idx === -1)
            continue;
        const key = line.slice(0, idx).trim();
        const rawValue = line.slice(idx + 1).trim();
        if (rawValue === 'true') {
            data[key] = true;
        }
        else if (rawValue === 'false') {
            data[key] = false;
        }
        else {
            data[key] = rawValue.replace(/^["']|["']$/g, '');
        }
    }
    return { data, body };
}
export function stringifyFrontmatter(data, body) {
    const lines = Object.entries(data).map(([key, value]) => `${key}: ${String(value)}`);
    return `---\n${lines.join('\n')}\n---\n\n${body.trim()}\n`;
}
export function kebabCase(input) {
    return input
        .trim()
        .replace(/([a-z])([A-Z])/g, '$1-$2')
        .replace(/[^a-zA-Z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .toLowerCase();
}
//# sourceMappingURL=markdown.js.map