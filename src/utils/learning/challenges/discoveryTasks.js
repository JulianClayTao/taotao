import { action, interleave, alternatives } from './tasks.js';
import { sky, animals } from '../../../config/discovery.js';
import { fieldNotes, animalTraits } from '../../../config/fieldNotes.js';
import { samples, experiments } from '../../../config/materialLabs.js';
import { natureStories } from '../../../config/natureStories.js';

const stories = [
    ...natureStories,
    ...fieldNotes.map(([id, name, rows]) => ({
        id,
        name,
        steps: rows.map(([name, clue, discovery]) => ({ name, clue, discovery })),
        illustrated: true
    }))
];

export function fieldTasks(level) {
    const groups = stories.map((story, offset) =>
        story.steps.map((_, i) => {
            const index = (i + offset) % story.steps.length;
            const entry = story.steps[index];
            const names = story.steps.map((s) => s.name);
            let prompt = '看图认一认，这是哪一步？';
            let steps = [action(entry.name, names)];
            let fact = entry.discovery;
            if (level === 1) {
                const next = index < names.length - 1 ? index + 1 : index - 1;
                prompt = index < names.length - 1 ? '接下来会发生什么？' : '在这一步之前是什么？';
                steps = [action(names[next], names)];
                fact = story.steps[next].discovery;
            }
            if (level === 2) {
                prompt = '读线索，选出这一步和它的上一步';
                steps = [action(entry.name, names)];
                if (index) {
                    steps.push(action(names[index - 1], names));
                    fact = names[index - 1] + ' → ' + entry.name + '。' + entry.discovery;
                } else prompt = '根据线索找画面，故事从哪一步开始？';
            }
            return {
                kind: 'field',
                id: story.id + '-' + index,
                story,
                index,
                steps,
                prompt,
                fact,
                tip: names.join(' → '),
                speech: entry.clue
            };
        })
    );
    return interleave(groups);
}

function identity(rows, space, level) {
    return rows.map((row, index) => {
        const [name, description, question] = row;
        const message = level === 0 ? '观察插图，它的名字是？' : question;
        const options = rows.map((item) => item[0]);
        const code = (space ? 's' : 'a') + index;
        const fact = space ? row[4] : row[3];
        let step = alternatives(name, options, index + level, 4);
        if (!space && level) step = action(name, [name, ...row[4].map((i) => options[i])]);
        const prompt = space && level === 2 ? row[3] : message;
        const steps = [step];
        if (level === 2 && !space) {
            const traits = animalTraits[index];
            steps.push(action(traits[0], traits));
        }
        return {
            kind: 'identify',
            id: code,
            code,
            space,
            steps,
            prompt,
            fact,
            tip: description,
            speech: prompt
        };
    });
}

function shadows(level) {
    const tasks = [];
    for (let n = 0; n < 16; n++) {
        const size = 1 + Math.floor(n / 4);
        const ratio = 2 + (n % 4);
        const height = size * ratio;
        const value = [height, ratio, size][level];
        const prompt = ['屏幕上的影子有几格高？', '影子是木棒高度的几倍？', '木棒有几格高？'][
            level
        ];
        const labels = ['格', '倍', '格'];
        const choices = [value, value + 1, value === 1 ? value + 2 : value - 1].map(
            (i) => i + labels[level]
        );
        const details = [
            '木棒高' + size + '格，影子放大' + ratio + '倍。',
            '木棒高' + size + '格，影子高' + height + '格。',
            '影子高' + height + '格，是木棒的' + ratio + '倍。'
        ][level];
        const fact = '影子高 ' + height + ' 格 = 木棒 ' + size + ' 格 × ' + ratio + '。';
        tasks.push({
            kind: 'shadow',
            id: 'shadow' + n,
            size,
            ratio,
            height,
            details,
            prompt,
            steps: [action(choices[0], choices)],
            fact,
            speech: details + prompt,
            tip: '点亮小灯，沿着光线看。影子高度等于木棒高度乘放大倍数。'
        });
    }
    return tasks;
}

function samplesLab(level) {
    return interleave(
        experiments.map((experiment) =>
            experiment.items.map(({ icon, yes, fact }, index) => {
                const { kind, name, prompt, options, items, tip } = experiment;
                const other = items[(index + level + 1) % items.length];
                const pair = [icon, other.icon];
                const steps = [];
                if (!level) steps.push(action(options[Number(!yes)], options));
                if (level === 1) {
                    for (const result of [yes, other.yes])
                        steps.push(action(options[Number(!result)], options));
                }
                if (level === 2)
                    steps.push(action(yes === other.yes ? '一样' : '不一样', ['一样', '不一样']));
                const question = level === 2 ? '两件物品的结果一样吗？' : prompt;
                const names = pair.slice(0, level ? 2 : 1).map((i) => samples[i]);
                const result =
                    names
                        .map((label, i) => {
                            const answer = options[Number(!(i ? other.yes : yes))];
                            if (kind === 'wire') return '接入' + label + '，灯' + answer;
                            if (kind === 'magnet') return '磁铁' + answer + label;
                            return label + answer;
                        })
                        .join('，') + '。';
                return {
                    kind: 'lab',
                    id: kind + icon,
                    experiment: kind,
                    labName: name,
                    icons: pair,
                    names,
                    prompt: question,
                    steps,
                    speech: name + '实验。' + names.join('和') + '。' + question,
                    tip: level === 2 ? prompt : tip,
                    fact: level ? result : fact,
                    results: [yes, other.yes]
                };
            })
        )
    );
}

export function scienceTasks(level) {
    return interleave([
        shadows(level),
        identity(animals, false, level),
        samplesLab(level),
        identity(sky, true, level)
    ]);
}
