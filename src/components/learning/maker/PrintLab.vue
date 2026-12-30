<template>
    <!-- 颜色之外保留文字。每张版可独立收起或移位 -->
    <div class="printer">
        <div v-if="!state.free" class="swatches">
            <b>目标</b>
            <i
                v-for="(n, i) in data.target"
                :key="i"
                :class="{ dark: n === 7 || n === 3 }"
                :style="{ background: inks[n] }"
                >{{ names[n] }}</i
            >
        </div>
        <div class="plates">
            <button
                v-for="(plate, j) in data.plates"
                :key="plate + j"
                :class="{
                    active: (frame ? frame.layer : state.active) === j,
                    off: state.values[j] < 0
                }"
                class="spot"
                :data-action="j"
                :disabled="state.won"
                :aria-pressed="state.values[j] >= 0"
                :aria-label="inkNames[j] + '版'"
                @click="emit('act', j)"
            >
                <b>{{ inkNames[j] }} {{ state.values[j] === -1 ? '关' : '开' }}</b>
                <span v-for="i in 5" :key="i">
                    <i
                        v-if="plate[(i + 4 - Math.max(0, state.values[j])) % 5] === '1'"
                        :style="{ background: inks[2 ** j] }"
                    />
                </span>
            </button>
        </div>
        <div class="swatches">
            <b>印出</b>
            <i
                v-for="(n, i) in strip"
                :key="i"
                :class="{
                    dark: n === 7 || n === 3,
                    wrong: !state.free && state.show && state.last.wrong === i
                }"
                :style="{ background: inks[n] }"
                >{{ names[n] }}</i
            >
        </div>
    </div>
</template>
<script setup>
    import { computed } from 'vue';

    import { inkNames, impressions } from '@/utils/learning/maker/studio';

    const props = defineProps({
        kind: String,
        data: Object,
        state: Object,
        frame: Object,
        cursor: Number
    });
    const inks = [
        '#fffdf7',
        '#4fdbea',
        '#ff7bb5',
        '#525bcc',
        '#ffdb42',
        '#72de84',
        '#ff8261',
        '#293347'
    ];
    const names = ['白', '青', '品红', '蓝', '黄', '绿', '红', '黑'];
    const emit = defineEmits(['act']);
    const strip = computed(
        () => props.frame?.strip || impressions(props.data.plates, props.state.values)
    );
</script>
<style lang="scss" scoped>
    .printer {
        width: 96%;
        height: 94%;
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 3cqh;
        text-align: center;
        font-size: clamp(12px, 3.6cqw, 18px);
        color: #232753;
        .swatches,
        .plates button.spot {
            display: grid;
            grid-template-columns: 23% repeat(5, 1fr);
            grid-template-rows: minmax(0, 1fr);
            align-items: center;
            gap: 1cqw;
            padding: 2px;
            border: 2px solid transparent;
            line-height: 1.1;
        }
        .swatches {
            height: 19%;
            background: white;
            border-radius: 10px;
            i {
                font-style: normal;
                border-radius: 6px;
                display: grid;
                place-items: center;
                height: 100%;
                font-weight: bold;
                box-shadow: 0 1px 3px #3c33702b;
                &.dark {
                    color: white;
                }
                &.wrong {
                    outline: 3px dashed #be3845;
                }
            }
        }
        .plates {
            display: grid;
            grid-template-rows: repeat(3, minmax(0, 1fr));
            gap: 2cqh;
            min-height: 0;
            height: 52%;
            button.spot {
                box-shadow: none;
                background: #f9faffcd;
                color: #2f3760;
                font-size: inherit;
                min-height: 0;
                &.active {
                    border-color: #6043a4;
                    background: white;
                }
                &.off {
                    border: 1px dashed #797697;
                    span {
                        opacity: 0.28;
                    }
                }
                span {
                    height: 100%;
                    display: grid;
                    place-items: center;
                    background: #dfe4ed;
                    border-radius: 5px;
                    i {
                        width: 67%;
                        height: 80%;
                        border-radius: 50%;
                        border: 1px solid #43345655;
                    }
                }
            }
        }
        @container (max-height:190px) {
            font-size: clamp(12px, 8cqh, 15px);
            .swatches,
            .plates button.spot {
                padding: 0 2px;
            }
            gap: 1cqh;
            height: 100%;
            .swatches {
                height: 20%;
            }
            .plates {
                height: 56%;
                gap: 1cqh;
            }
        }
    }
</style>
