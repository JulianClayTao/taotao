<template>
    <!-- 左侧留存当前设计，右侧是可以剪折或重新画的空白模板 -->
    <div class="pair">
        <div v-for="copy in [true, false]" :key="String(copy)">
            <div>{{ copy ? '当前摆法' : '我再试一次' }}</div>
            <svg
                :viewBox="'-2 -2 ' + (cols * 28 + 4) + ' ' + (rows * 28 + 4)"
                role="img"
                :aria-label="copy ? '操作台上的图样' : '练习方格'"
                stroke="#486170"
                fill="none"
            >
                <g v-if="kind === 'mason'">
                    <g
                        v-for="(offset, i) in sketch.values"
                        :key="i"
                        :transform="'translate(0 ' + (rows - i - 1) * 28 + ')'"
                    >
                        <rect width="420" height="28" />
                        <path
                            v-for="j in 15"
                            :key="j"
                            :d="'M' + (j - 1) * 28 + ' 0V28'"
                            :stroke-dasharray="copy && (j - 1) % 3 === offset ? null : '1 3'"
                        />
                    </g>
                </g>
                <g v-else>
                    <g
                        v-for="(on, i) in sketch.values"
                        :key="i"
                        :transform="
                            'translate(' + (i % cols) * 28 + ' ' + Math.floor(i / cols) * 28 + ')'
                        "
                    >
                        <rect width="28" height="28" :stroke-dasharray="cube ? '3 1' : null" />
                        <template v-if="cube">
                            <rect
                                v-if="copy && on"
                                x="2"
                                y="2"
                                width="24"
                                height="24"
                                stroke-width="2.5"
                            />
                            <text
                                x="14"
                                y="17"
                                text-anchor="middle"
                                fill="#254051"
                                stroke="none"
                                font-size="10"
                            >
                                {{ i + 1 }}
                            </text>
                        </template>
                        <text
                            v-else-if="sketch.blocked.includes(i)"
                            x="14"
                            y="18"
                            text-anchor="middle"
                            fill="#254051"
                            stroke="none"
                            font-size="11"
                        >
                            窗
                        </text>
                        <path v-else-if="copy && on" d="M0 0L28 28" stroke-width="3" />
                    </g>
                </g>
            </svg>
        </div>
    </div>
</template>
<script setup>
    const props = defineProps({ kind: String, sketch: Object });
    const cube = props.kind === 'cube';
    const cols = cube ? 5 : props.sketch.cols || 15;
    const rows = cube ? 5 : props.sketch.rows || props.sketch.values.length;
</script>
<style scoped lang="scss">
    .pair {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
        text-align: center;
        svg {
            width: 100%;
            height: clamp(120px, 25vw, 224px);
            margin-top: 5px;
        }
        @media print {
            svg {
                height: 60mm;
            }
        }
    }
</style>
