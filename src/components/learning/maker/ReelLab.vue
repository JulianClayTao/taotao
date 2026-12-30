<template>
    <!-- 舞台和本地导出的动画共用同一只兔子和坐标 -->
    <div class="studio">
        <svg ref="film" viewBox="0 0 480 162" role="img" aria-label="小兔沿着你设计的高度跳跃">
            <rect width="480" height="162" rx="18" fill="#a0def6" />
            <circle cx="416" cy="37" r="22" fill="#ffe68a" />
            <path
                d="M26 36Q18 15 44 16Q61 -6 72 19Q96 14 97 36ZM240 44Q237 23 256 26Q265 4 286 24Q303 23 306 44Z"
                fill="#fffc"
            />
            <path d="M0 114Q74 50 159 91T300 101Q402 54 480 99V144H0" fill="#78bf99" />
            <path
                d="M0 124Q95 99 206 130T480 110V147Q480 162 464 162H16Q0 162 0 147"
                fill="#c2e887"
            />
            <path d="M8 142H472" stroke="#51956a" stroke-width="4" />
            <g v-if="!state.free">
                <g
                    v-for="i in data.fence"
                    :key="i"
                    :transform="'translate(' + positions[i].x + ' 141)'"
                    stroke="#915129"
                    stroke-width="3"
                    fill="#eda55e"
                >
                    <rect x="-16" y="-42" width="8" height="42" />
                    <rect x="8" y="-42" width="8" height="42" />
                    <rect x="-21" y="-40" width="42" height="13" />
                </g>
                <g v-for="(h, i) in data.stars" :key="'star' + i">
                    <path
                        v-if="h !== null"
                        :transform="'translate(' + positions[i].x + ' ' + (137 - h * 28) + ')'"
                        d="M0 -13L5 -5L14 -3L7 4L9 13L0 9L-9 13L-7 4L-14 -3L-5 -5Z"
                        fill="#ffe558"
                        stroke="#ac651e"
                        stroke-width="2"
                    />
                </g>
            </g>
            <polyline
                :points="positions.map((p) => p.x + ',' + p.y).join(' ')"
                fill="none"
                stroke="#335784"
                stroke-width="2.5"
                stroke-dasharray="4 5"
            />
            <g class="actor" :transform="'translate(' + actor.x + ' ' + actor.y + ')'">
                <g fill="#fff7eb" stroke="#814951" stroke-width="2">
                    <circle cx="-16" cy="-11" r="6" />
                    <ellipse cy="-11" rx="14" ry="11" fill="#ff8871" />
                    <ellipse cx="-10" cy="-2" rx="8" ry="4" />
                    <ellipse cx="10" cy="-2" rx="8" ry="4" />
                    <path
                        d="M-13 -32C-28 -53 -9 -62 -4 -36L3 -36C2 -61 21 -57 12 -32C32 -13 -19 -7 -17 -25Z"
                    />
                </g>
                <path
                    d="M-10 -39L-14 -46M8 -39L10 -47"
                    stroke="#f3968f"
                    stroke-width="4"
                    stroke-linecap="round"
                />
                <circle cx="-2" cy="-26" r="2.5" fill="#40324c" />
                <circle cx="12" cy="-26" r="2.5" fill="#40324c" />
                <path d="M2 -22Q5 -17 8 -22" fill="none" stroke="#6f3841" stroke-width="2" />
                <ellipse cx="-9" cy="-22" rx="4" ry="2" fill="#ffa0a3" />
            </g>
        </svg>

        <!-- 每列一帧，格子允许直接选择高度 -->
        <div class="timeline" :style="{ '--count': v.length }">
            <div
                v-for="(height, i) in v"
                :key="i"
                class="column"
                :class="{ now: frame?.i === i, miss: frame?.i === i && frame.error }"
            >
                <button
                    v-for="h in [3, 2, 1, 0]"
                    :key="h"
                    class="spot"
                    :data-action="i * 4 + h"
                    :aria-label="'第' + (i + 1) + '帧高度' + h"
                    :aria-pressed="height === h"
                    :disabled="state.won || (!state.free && (!i || i === v.length - 1))"
                    @click="emit('act', 4 * i + h)"
                >
                    <span v-if="!state.free && data.stars[i] === h">★</span>
                    <span v-else-if="!state.free && data.fence.includes(i) && h < 2">栏</span>
                    <template v-else>{{ h }}</template>
                </button>
            </div>
        </div>
    </div>
</template>
<script setup>
    import { ref, computed } from 'vue';

    const props = defineProps({
        kind: String,
        state: Object,
        data: Object,
        frame: Object,
        cursor: Number
    });
    const film = ref(null);
    const emit = defineEmits(['act']);
    const v = computed(() => props.state.values);
    const positions = computed(() =>
        v.value.map((h, i) => ({ x: 32 + (416 * i) / (v.value.length - 1), y: 141 - 28 * h }))
    );
    const actor = computed(() => positions.value[props.frame?.i || 0]);

    const filmAction = {
        save() {
            const svg = film.value.cloneNode(true);
            const rabbit = svg.querySelector('.actor');
            const animation = document.createElementNS(
                'http://www.w3.org/2000/svg',
                'animateTransform'
            );
            animation.setAttribute('attributeName', 'transform');
            animation.setAttribute('type', 'translate');
            animation.setAttribute('values', positions.value.map((p) => p.x + ' ' + p.y).join(';'));
            animation.setAttribute('calcMode', 'discrete');
            animation.setAttribute('dur', v.value.length * 320 + 'ms');
            animation.setAttribute('repeatCount', '3');
            animation.setAttribute('fill', 'freeze');
            rabbit.removeAttribute('transform');
            rabbit.append(animation);
            svg.setAttribute('width', '960');
            svg.setAttribute('height', '324');
            const link = document.createElement('a');
            link.href =
                'data:image/svg+xml;charset=utf-8,' +
                encodeURIComponent(new XMLSerializer().serializeToString(svg));
            link.download = '小兔动画-' + v.value.join('') + '.svg';
            link.click();
        }
    };
    defineExpose({ save: filmAction.save });
</script>
<style scoped lang="scss">
    .studio {
        display: grid;
        width: 97%;
        height: 96%;
        grid-template: minmax(0, 1.25fr) minmax(108px, 1fr) / minmax(0, 1fr);
        gap: 5px;
        .timeline {
            display: grid;
            grid-template-columns: repeat(var(--count), minmax(0, 1fr));
            gap: 3px;
        }
        .column {
            display: grid;
            grid-template-rows: repeat(4, minmax(0, 1fr));
            gap: 2px;
            &.now {
                outline: 3px solid #3770c5;
                border-radius: 7px;
                &.miss {
                    outline-color: #dc4f32;
                }
            }
            .spot {
                background: #fffbefdb;
                font-size: clamp(12px, 3cqw, 18px);
                border: none;
                padding: 0;
                min-height: 0;
                box-shadow: none;
                color: #515477;
                border-radius: 5px;
                span {
                    color: #ab5516;
                }
                &[aria-pressed='true'] {
                    background: #26599c;
                    color: white;
                    span {
                        color: #ffe881;
                    }
                }
            }
        }
        @container (max-height:230px) and (min-width:410px) {
            grid-template: minmax(0, 1fr) / minmax(0, 1fr) minmax(230px, 50%);
        }
    }
</style>
