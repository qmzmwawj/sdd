export function printCodeCommandNotice(mode) {
    const aliases = {
        all: '/code all',
        'func-only': '/code all func only',
        'test-only': '/code all test only',
    };
    console.log(`Code generation is driven by the AI slash command ${aliases[mode]}.`);
    console.log('Run sdd init to generate Cursor command files, then invoke the slash command in your AI IDE.');
}
//# sourceMappingURL=code.js.map