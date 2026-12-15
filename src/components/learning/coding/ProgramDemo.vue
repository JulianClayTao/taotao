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
        <BunnyPath :puzzle="sample.rows" :route="route" :collected="collected" :won="won" />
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

    import { useProgramRun } from '@/hooks/useProgramRun';
    import { blockLabel } from '@/utils/learning/program';

    const props = defineProps({ chapter: { type: Number, required: true } });
    const examples = [
        {
            label: '顺序',
            caption: '依次走',
            arrows: [3, 3, 2],
            rows: ['.~..', 'S.C~', '~~H.'],
            tip: '按顺序向右两格，再向下一格。'
        },
        {
            label: '循环',
            caption: '重复 2 次',
            arrows: [3, 2],
            rows: ['S.~~', '~C.~', '~~H.'],
            tip: '右、下是一组。第一组结束后，再走一组。'
        },
        {
            label: '条件',
            caption: '重复 3 次',
            arrows: [3, 5],
            rows: ['..CH', 'S.F~', '..~~'],
            tip: '向右一步，检查脚下。只有遇到花才向上。'
        }
    ];
    const selected = ref(Math.max(0, Math.min(2, props.chapter - 2)));
    const { route, collected, frame, running, won, runAction } = useProgramRun(
        () => sample.value.rows,
        () => blocks.value,
        () => -1,
        undefined,
        0.5
    );
    const sample = computed(() => examples[selected.value]);
    const blocks = computed(() => {
        if (!selected.value) return sample.value.arrows;
        return [{ repeat: selected.value + 1, body: sample.value.arrows }];
    });
    const current = computed(() => {
        if (!frame.value) return -1;
        return selected.value ? frame.value.offset : frame.value.index;
    });
    const explain = computed(() => {
        if (won.value) return '成功回家！换个例子，猜猜小兔会怎么走。';
        if (!frame.value) return sample.value.tip;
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
