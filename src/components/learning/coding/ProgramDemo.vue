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
        />
        <div class="line">
            <strong>{{ sample.caption }}</strong>
            <b v-for="(arrow, i) in sample.arrows" :key="i" :class="{ lit: current === i }">{{
                blockLabel(arrow)
            }}</b>
            <span v-if="frame?.repeat > 1">第 {{ frame.round }} 轮</span>
        </div>
        <p role="status">{{ explain }}</p>
        <div class="play">
            <button class="sunny" @click="runAction.toggle">{{
                running ? '暂停演示' : '播放示范'
            }}</button>
            <button :disabled="running" @click="runAction.step">走一步</button>
        </div>
    </div>
</template>
<script setup>
    import { ref, computed } from 'vue';

    import BunnyPath from '../BunnyPath.vue';

    import { examples } from '@/config/codeExamples';
    import { useProgramRun } from '@/hooks/useProgramRun';
    import { blockLabel } from '@/utils/learning/program';

    const props = defineProps({ chapter: { type: Number, required: true } });
    // 前三章教顺序，调试章复习条件。第七章起逐章对应机关示范。
    const lessons = [0, 0, 0, 1, 2, 2, 3, 4, 5, 6, 7, 8];
    const selected = ref(lessons[props.chapter] ?? 0);
    const { board, route, collected, frame, running, won, runAction } = useProgramRun(
        () => sample.value.rows,
        () => blocks.value,
        () => -1,
        undefined,
        0.5
    );
    const sample = computed(() => examples[selected.value]);
    const blocks = computed(() => {
        if (!sample.value.repeat) return sample.value.arrows;
        return [{ repeat: sample.value.repeat, body: sample.value.arrows }];
    });
    const current = computed(() => {
        if (!frame.value) return -1;
        return sample.value.repeat ? frame.value.offset : frame.value.index;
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
            selected.value = i;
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
            grid-template-columns: repeat(9, minmax(0, 1fr));
            gap: 4px;
            button {
                font-size: 15px;
                padding: 2px;
                white-space: nowrap;
            }
            @media (max-width: 530px) and (min-height: 521px), (max-width: 480px) {
                grid-template-columns: repeat(5, minmax(0, 1fr));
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
        .line {
            justify-content: center;
            font-size: 14px;
            b {
                padding: 3px 7px;
                background: #d9efff;
                border-radius: 10px;
                font: bold 21px/1.2 system-ui;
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
