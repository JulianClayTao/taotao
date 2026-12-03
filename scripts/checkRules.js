import * as prettier from 'prettier';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { parse, babelParse } from 'vue/compiler-sfc';
import { spawnSync, execFileSync } from 'node:child_process';

// 检查工作树中的实际内容，包含已暂存、未暂存和新文件。也可以显式传入文件列表。
function changedFiles() {
    const git = (...args) =>
        execFileSync('git', args, { encoding: 'utf8' }).split('\0').filter(Boolean);
    const staged = git('diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z');
    const modified = git('diff', '--name-only', '--diff-filter=ACMR', '-z');
    const untracked = git('ls-files', '--others', '--exclude-standard', '-z');
    return [...new Set([...staged, ...modified, ...untracked])];
}

function compare(left, right) {
    return left.length - right.length || left.localeCompare(right, 'en');
}

function importGroup(source) {
    if (source.endsWith('.vue')) return 1;
    return /^(?:\.|@\/)/.test(source) ? 2 : 0;
}

function setupSection(node) {
    if (node.type === 'ImportDeclaration') return 1;
    const init = node.declarations?.[0]?.init ?? node.expression;
    const call = init?.callee?.name;
    if (call === 'defineProps' || call === 'withDefaults') return 2;
    if (call === 'reactive') return 4;
    if (call === 'defineEmits') return 6;
    if (call === 'computed') return 7;
    if (call === 'watch' || call === 'watchEffect') return 8;
    if (/^on[A-Z]/.test(call ?? '')) return 9;
    if (node.declarations?.[0]?.id?.name?.endsWith('Action') && init?.type === 'ObjectExpression')
        return 10;
    if (call === 'defineExpose') return 11;
    if (node.type !== 'VariableDeclaration') return 0;
    if (
        node.kind === 'const' &&
        /^(?:.*Literal|ArrayExpression|ObjectExpression)$/.test(init?.type)
    )
        return 3;
    return 5;
}

function checkScript(code, setup, report) {
    const nodes = babelParse(code, { sourceType: 'module', plugins: ['typescript', 'jsx'] }).program
        .body;
    let previous;
    let section = 0;
    for (const node of nodes) {
        const line = node.loc.start.line;
        if (node.type === 'ImportDeclaration') {
            const source = node.source.value;
            const group = importGroup(source);
            if (previous) {
                const separate = line > previous.end + 1;
                if (
                    group < previous.group ||
                    (group === previous.group && compare(previous.source, source) > 0)
                )
                    report(line, 'import 来源顺序');
                if ((group !== previous.group) !== separate) report(line, 'import 分组空行');
            }
            const names = node.specifiers
                .filter((item) => item.type === 'ImportSpecifier')
                .map((item) => item.imported.name ?? item.imported.value);
            if (names.some((name, i) => i > 0 && compare(names[i - 1], name) > 0))
                report(line, '命名导入顺序');
            previous = { source, group, end: node.loc.end.line };
        }
        if (!setup) continue;
        const initType = node.declarations?.[0]?.init?.type;
        if (
            node.type === 'FunctionDeclaration' ||
            ['ArrowFunctionExpression', 'FunctionExpression'].includes(initType)
        )
            report(line, '页面方法应按职责归入 Action');
        const next = setupSection(node);
        // 项目允许 defineEmits 提前声明。
        if (!next || next === 6) continue;
        if (next < section) report(line, 'script setup 分区顺序');
        section = Math.max(next, section);
    }
}

async function checkFile(file) {
    let source;
    const info = await prettier.getFileInfo(file);
    if (info.ignored || !info.inferredParser) return;
    try {
        source = await readFile(file, 'utf8');
    } catch (error) {
        if (error.code === 'ENOENT') return;
        throw error;
    }
    const report = (line, reason) => {
        console.error(`${file}:${line} ${reason}`);
        process.exitCode = 1;
    };
    const config = await prettier.resolveConfig(file);
    if (!(await prettier.check(source, { ...config, filepath: file })))
        report(1, '与项目 Prettier 格式不一致');
    if (file.endsWith('.vue')) {
        if (source.trimEnd().split('\n').length > 1000) report(1, 'Vue 文件超过 1000 行');
        const { descriptor, errors } = parse(source, { filename: file });
        if (errors.length) throw errors[0];
        const blocks = [
            descriptor.template,
            descriptor.script,
            descriptor.scriptSetup,
            ...descriptor.styles
        ].filter(Boolean);
        if (
            blocks.some(
                (block, i) => i > 0 && block.loc.start.offset < blocks[i - 1].loc.start.offset
            )
        )
            report(1, 'Vue 顶层块顺序');
        for (const block of [descriptor.script, descriptor.scriptSetup].filter(Boolean)) {
            checkScript(block.content, Boolean(block.setup), (line, msg) =>
                report(line + block.loc.start.line - 1, msg)
            );
        }
    } else if (/\.[cm]?[jt]sx?$/.test(file)) {
        checkScript(source, false, report);
    }
}

const explicit = process.argv.slice(2);
const inRepository =
    spawnSync('git', ['rev-parse', '--is-inside-work-tree'], {
        encoding: 'utf8'
    }).stdout?.trim() === 'true';
if (explicit.length || inRepository) {
    for (const file of explicit.length ? explicit : changedFiles()) {
        try {
            await checkFile(path.normalize(file));
        } catch (error) {
            console.error(`${file} ${error.message ?? error}`);
            process.exitCode = 1;
        }
    }
    if (!process.exitCode) console.log('项目规则检查通过');
} else {
    console.log('当前目录没有 Git 变更清单，可向 check:rules 显式传入文件。');
}
