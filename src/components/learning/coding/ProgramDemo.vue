<template>
    <!-- 演示用独立的小地图，不写入关卡或作品 -->
    <div class="demo">
        <div class="switch">
            <button
                v-for="(example, i) in examples"
                :key="example.label"
                :aria-pressed="i === selected"
                @click="demoAction.select(i)"
                >{{ example.label }}</button
            >
        </div>
        <BunnyPath
            :board="board"
            :theme="sample.theme"
            :teleport="frame?.portal !== undefined"
            :puzzle="sample.rows"
            :route="route"
            :collected="collected"
            :won="won"
            :predicting="predicting && !won"
            :miss="miss"
            @guess="demoAction.guess"
        />

        <!-- 猜落点时亮起下一条待执行指令，演示时亮起刚执行的指令 -->
        <div class="line">
            <strong>{{ repairing ? '修程序' : sample.caption }}</strong>
            <b
                v-for="(arrow, i) in arrows"
                :key="i"
                :class="{ lit: current === i, broken: repairing && i === broken && !won }"
                >{{ blockLabel(arrow) }}</b
            >
            <span v-if="highlight?.repeat > 1">第 {{ highlight.round }} 轮</span>
        </div>
        <p v-if="repairing" role="status">{{ repairNote }}</p>
        <p v-else role="status">{{ predicting ? question : explain }}</p>
        <div class="play">
            <template v-if="repairing">
                <button @click="demoAction.repair">返回</button>
                <button
                    v-if="won"
                    @click="demoAction.select((selected + 1) % examples.length)"
                    class="sunny"
                    >下一组 →</button
                >
                <template v-else>
                    <button
                        v-for="(move, i) in moves"
                        :key="move.key"
                        class="fix"
                        :aria-pressed="replacement === i"
                        :aria-label="'改为向' + move.label"
                        @click="demoAction.replace(i)"
                        >{{ move.arrow }}</button
                    >
                    <button class="sunny" @click="runAction.toggle">{{
                        running ? '暂停' : '试跑'
                    }}</button>
                </template>
            </template>
            <template v-else-if="predicting">
                <button @click="demoAction.toggle">看示范</button>
                <button v-if="won" @click="demoAction.select(selected)">再猜一次</button>
                <button v-else @click="demoAction.hint"
                    >提示 · 第 {{ frameIndex + 2 }} / {{ frames.length }} 步</button
                >
                <button
                    v-if="won"
                    class="sunny"
                    @click="demoAction.select((selected + 1) % examples.length)"
                    >下一组 →</button
                >
            </template>
            <template v-else>
                <button class="sunny" @click="runAction.toggle">{{
                    running ? '暂停演示' : '播放示范'
                }}</button>
                <button :disabled="running" @click="runAction.step">走一步</button>
                <button @click="demoAction.toggle">猜落点</button>
                <button @click="demoAction.repair">修程序</button>
            </template>
        </div>
    </div>
</template>
<script setup>
    import { ref, computed } from 'vue';

    import BunnyPath from '../BunnyPath.vue';

    import { moves } from '@/config/coding';
    import { examples } from '@/config/codeExamples';
    import { useProgramRun } from '@/hooks/useProgramRun';
    import { blockLabel } from '@/utils/learning/program';
    import { recordStudy } from '@/services/learning/studyLog';

    const props = defineProps({ chapter: { type: Number, required: true } });
    // 按课程章序打开对应示范，保留原有预测记录。
    const lessons = [0, 9, 10, 1, 2, 11, 3, 4, 5, 6, 7, 8];
    const selected = ref(lessons[props.chapter] ?? 0);
    const predicting = ref(false);
    const repairing = ref(false);
    const replacement = ref(null);
    const miss = ref(null);
    const help = ref(false);
    const assisted = ref(false);
    const { board, route, collected, frame, frames, frameIndex, running, won, message, runAction } =
        useProgramRun(
            () => sample.value.rows,
            () => blocks.value,
            () => -1,
            (ok) => {
                if (!repairing.value) return;
                recordStudy('coding', '修复-' + sample.value.label, ok ? 'completed' : 'retry');
            },
            0.65
        );
    const emit = defineEmits(['lesson']);
    const sample = computed(() => examples[selected.value]);
    const broken = computed(() => Math.floor(sample.value.arrows.length / 2));
    const arrows = computed(() => {
        const list = sample.value.arrows;
        if (!repairing.value) return list;
        const copy = [...list];
        const old = copy[broken.value];
        // 保留花朵条件，只改方向。首次显示的是相反方向。
        const opposite = [3, 2, 1, 0];
        const direction = replacement.value ?? opposite[old % moves.length];
        copy[broken.value] = old - (old % moves.length) + direction;
        return copy;
    });
    const blocks = computed(() => {
        if (!sample.value.repeat) return arrows.value;
        return [{ repeat: sample.value.repeat, body: arrows.value }];
    });
    const next = computed(() => frames.value[frameIndex.value + 1]);
    const highlight = computed(() => (predicting.value && !won.value ? next.value : frame.value));
    const current = computed(() => {
        if (!highlight.value) return -1;
        return sample.value.repeat ? highlight.value.offset : highlight.value.index;
    });
    const repairNote = computed(() => {
        if (won.value) return '修好啦！改了第 ' + (broken.value + 1) + ' 个箭头，小兔到家了。';
        if (running.value) return '跟着亮起的箭头，看小兔往哪儿走。';
        if (frame.value && frameIndex.value < frames.value.length - 1)
            return '暂停啦，可以继续试跑，或换一个方向。';
        if (message.value) return (frame.value?.error || message.value) + ' 换个方向试试。';
        return '橙框里的箭头走反了。选方向换掉它，试跑看看！';
    });
    const question = computed(() => {
        if (won.value) return '小兔到家啦！完成了 ' + frames.value.length + ' 次判断。';
        const step = next.value;
        if (!step) return '';
        if (help.value) {
            const width = sample.value.rows[0].length;
            return (
                '找第 ' +
                (Math.floor(step.at / width) + 1) +
                ' 行、第 ' +
                ((step.at % width) + 1) +
                ' 列。' +
                sample.value.tip
            );
        }
        if (miss.value !== null) {
            if (step.skip) return '脚下没有花，这条要跳过。点小兔所在的格子。';
            if (step.portal !== undefined) return '进旋涡后会从另一个旋涡出来。再点点看。';
            if (sample.value.theme === 'box' && step.event)
                return '猜小兔的位置哦。推完箱子，小兔站在箱子原来的格子。';
            if (sample.value.rows.join('')[miss.value] === '~')
                return '小兔不能跳进小溪。再看亮起的箭头。';
            return '再试一次。' + sample.value.tip;
        }
        const instruction = blockLabel(step.code, true);
        if (step.conditional) return instruction + '。不走就点小兔。';
        if (!frame.value) return instruction + '。点一点，小兔会停在哪一格？';
        const last = frame.value;
        const result = last.event || (last.skip ? '跳过啦！' : '猜对了！');
        return result + '接着' + instruction + '，点下一格。';
    });
    const explain = computed(() => {
        if (won.value) return '成功回家！换个例子，猜猜小兔会怎么走。';
        if (!frame.value) return sample.value.tip;
        if (frame.value.event) return frame.value.event;
        if (sample.value.theme === 'ice') return '一块向右的积木，滑过了两块冰面！';
        if (sample.value.theme === 'key' || sample.value.theme === 'mix')
            return '栅栏打开了，向右通过。';
        if (frame.value.skip) return '这里没有花，跳过向上，小兔留在原地。';
        if (frame.value.conditional) return '脚下有花，向上走一格，采到胡萝卜！';
        return '执行亮起的积木，' + blockLabel(frame.value.code, true) + '走一格。';
    });

    const demoAction = {
        select(i) {
            runAction.reset();
            replacement.value = null;
            selected.value = i;
            emit('lesson', sample.value);
            miss.value = null;
            help.value = false;
            assisted.value = false;
        },

        repair() {
            repairing.value = !repairing.value;
            demoAction.select(selected.value);
        },

        replace(direction) {
            runAction.reset();
            replacement.value = direction;
        },

        toggle() {
            predicting.value = !predicting.value;
            demoAction.select(selected.value);
        },

        retry() {
            if (!assisted.value) recordStudy('coding', '预测-' + sample.value.label, 'retry');
            assisted.value = true;
        },

        hint() {
            demoAction.retry();
            miss.value = null;
            help.value = true;
        },

        guess(i) {
            if (!predicting.value || !next.value) return;
            help.value = false;
            if (next.value.at !== i) {
                demoAction.retry();
                miss.value = i;
                return;
            }
            miss.value = null;
            runAction.step();
            if (won.value)
                recordStudy(
                    'coding',
                    '预测-' + sample.value.label,
                    assisted.value ? 'guided' : 'independent'
                );
        }
    };
</script>
<style scoped lang="scss">
    .demo {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        grid-template-rows: auto clamp(130px, 26dvh, 248px) auto auto auto;
        gap: 8px;
        .switch,
        .play,
        .line {
            display: flex;
            align-items: center;
            gap: 6px;
            button {
                flex: 1;
                padding-inline: 3px;
                min-height: 36px;
            }
        }
        .switch {
            display: grid;
            grid-template-columns: repeat(6, minmax(0, 1fr));
            gap: 4px;
            button {
                font-size: 15px;
                padding: 2px;
                white-space: nowrap;
            }
            @media (max-width: 530px) and (min-height: 521px), (max-width: 480px) {
                grid-template-columns: repeat(6, minmax(0, 1fr));
                button {
                    font-size: 14px;
                    min-height: 32px;
                }
            }
        }
        @media (max-height: 660px) {
            grid-template-rows: auto clamp(88px, 22dvh, 145px) auto auto auto;
            gap: 5px;
        }
        @media (max-height: 520px) and (min-width: 481px) {
            grid-template-columns: 42% minmax(0, 1fr);
            grid-template-rows: auto auto minmax(30px, auto) auto;
            .switch {
                grid-template-columns: repeat(12, minmax(0, 1fr));
                grid-column: span 2;
                button {
                    min-height: 29px;
                    font-size: 13px;
                }
            }
            .meadow {
                grid-row: 2 / 5;
            }
            .play button {
                min-height: 32px;
                padding: 2px;
            }
            .line {
                gap: 3px;
                font-size: 13px;
            }
            p {
                font-size: 13px;
                align-self: center;
                line-height: 1.25;
            }
        }
        .play .fix {
            font-size: 22px;
            min-width: 0;
        }
        .line {
            flex-wrap: wrap;
            & .broken {
                outline: 3px solid #d15920;
                background: #ffedcd;
            }
            justify-content: center;
            font-size: 14px;
            b {
                padding: 3px clamp(3px, 0.75vw, 7px);
                background: #d9efff;
                border-radius: 10px;
                font: bold clamp(16px, 3vw, 21px)/1.2 system-ui;
                &.lit {
                    background: #ffdc69;
                }
            }
        }
        p {
            font-size: 15px;
            text-align: center;
            font-weight: 700;
        }
    }
</style>
