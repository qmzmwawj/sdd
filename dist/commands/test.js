export function printTestCommandNotice(mode) {
    const aliases = {
        all: '/test all',
        verify: '/test verify',
    };
    const descriptions = {
        all: 'Run unit tests and E2E tests for SDD stories.',
        verify: 'Verify test coverage against MRD, changelog and integration mapping.',
    };
    console.log(`Test workflow is driven by the AI slash command ${aliases[mode]}.`);
    console.log(descriptions[mode]);
    console.log('Run sdd init to generate AI tool command files, then invoke the slash command in your IDE.');
}
//# sourceMappingURL=test.js.map