<template>
    <!-- 光从正左方水平射入，反射方向角是镜面方向角的两倍 -->
    <svg
        v-if="kind === 'mirror'"
        class="scene"
        role="img"
        viewBox="0 0 560 356"
        :aria-label="description"
    >
        <path d="M60 282H506M280 280V25" stroke="#ddd9ff70" stroke-dasharray="5 7" />
        <circle v-for="i in 9" :key="i" v-bind="opticsAction.point(i - 5)" r="5" fill="#b8bfd8" />
        <g v-if="!state.free" :transform="star" stroke-width="3">
            <circle r="32" fill="#ffdd5d26" />
            <path
                d="M0 -25L7 -9L25 -7L12 5L16 22L0 14L-16 22L-12 5L-25 -7L-7 -9Z"
                fill="#ffd451"
                stroke="#fff3af"
                stroke-linejoin="round"
            />
            <path
                d="M-6 -3v4M6 -3v4M-3 5q3 4 6 0"
                fill="none"
                stroke="#8d4739"
                stroke-linecap="round"
            />
        </g>

        <g
            v-if="state.show && state.hit && !state.free && !state.won"
            :transform="
                'translate(280 282) rotate(' + angle + ') translate(0 -220) rotate(' + -angle + ')'
            "
        >
            <circle r="19" fill="#3ad9b2" />
            <path d="M-10 0L-4 6L10 -8" stroke="#123657" stroke-width="5" fill="none" />
        </g>
        <g transform="translate(22 282)">
            <rect x="1" y="-17" width="57" height="34" rx="12" fill="#f9924b" />
            <path d="M38 -18L72 -31V31L38 18Z" fill="#ffbc57" />
            <rect x="64" y="-31" width="14" height="62" fill="#fff6a8" rx="7" />
            <path d="M10 -6H25" stroke="#fff6b8" stroke-width="6" stroke-linecap="round" />
        </g>
        <path d="M100 282H280" stroke="#fff2a1" stroke-width="6" />
        <path d="M167 274L185 282L167 290" fill="none" stroke="#fff2a1" stroke-width="5" />
        <g :transform="'translate(280,282) rotate(' + (-45 + angle / 2) + ')'">
            <rect x="-62" y="0" width="124" height="14" fill="#68b6e6" rx="6" />
            <path d="M-62 0H62" stroke="#d0fcff" stroke-width="6" stroke-linecap="round" />
            <path d="M0 -100V55" stroke-dasharray="6 5" stroke="#ffffff88" stroke-width="2" />
        </g>
        <g :transform="'translate(280,282) rotate(' + angle + ')'">
            <path d="M0 0V-182" stroke="#fff6b880" stroke-width="4" stroke-dasharray="6 9" />
            <path
                v-if="state.show"
                :key="state.runs"
                d="M0 0V-192"
                stroke="#fff287"
                stroke-width="8"
                class="beam"
            />
        </g>
        <circle cx="280" cy="282" r="8" fill="#fff9b5" />
        <text x="351" y="300">镜面偏转 {{ angle / 2 }}°</text>
        <text x="351" y="330">光线偏转 {{ angle }}°</text>
    </svg>

    <!-- 各条彩光在第一片挡住它的滤片处停止 -->
    <svg v-else class="scene" viewBox="0 0 560 335" role="img" :aria-label="description">
        <rect
            x="18"
            y="91"
            width="72"
            height="155"
            rx="25"
            fill="#696899"
            stroke="#aea9db"
            stroke-width="4"
        />
        <rect x="68" y="100" width="22" height="137" rx="11" :fill="colors[data.source]" />
        <text x="54" y="284" text-anchor="middle">{{ lightNames[data.source] }}</text>
        <rect x="463" y="75" width="80" height="190" rx="22" fill="#f3efff" />
        <rect
            x="470"
            y="82"
            width="66"
            height="176"
            rx="18"
            :fill="state.show ? colors[state.last.value] : colors[0]"
        />
        <text x="502" y="295" text-anchor="middle">{{ screenLabel }}</text>
        <g v-for="(n, i) in 3" :key="i" :transform="'translate(' + (160 + 114 * i) + ' 53)'">
            <rect
                x="-18"
                width="36"
                height="223"
                rx="10"
                stroke-width="3"
                :stroke="colors[state.values[i]] || '#9699be'"
                :stroke-dasharray="state.values[i] ? null : '7 9'"
                :fill="colors[state.values[i]] || 'none'"
                fill-opacity=".4"
            />
            <text y="-16" text-anchor="middle">
                {{ state.values[i] ? lightNames[state.values[i]].replace('光', '片') : n }}
            </text>
            <path d="M-34 226h68l10 16h-88Z" fill="#9b9bd4" />
        </g>
        <g v-if="state.show" :key="state.runs">
            <path
                v-for="line in rays"
                :key="line.bit"
                :d="line.path"
                :stroke="colors[line.bit]"
                class="beam"
                stroke-width="11"
                stroke-linecap="round"
            />
        </g>
    </svg>
</template>

<script setup>
    import { computed } from 'vue';

    import { lamps, colors, lightNames } from '@/config/lightLab';

    const props = defineProps({ kind: String, data: Object, state: Object });
    const angle = computed(() => props.state.values[0] * 15);
    const star = computed(() => {
        const i = Math.min(props.state.index, props.data.goals.length - 1);
        const { cx, cy } = opticsAction.point(props.data.goals[i]);
        return 'translate(' + cx + ' ' + cy + ')';
    });
    const rays = computed(() =>
        lamps
            .filter((bit) => bit & props.data.source)
            .map((bit) => {
                const end = props.state.values.findIndex((mask) => !(mask & bit));
                const x = end === -1 ? 463 : 160 + 114 * end;
                return { bit, path: 'M91 ' + (119 + lamps.indexOf(bit) * 51) + 'H' + x };
            })
    );
    const screenLabel = computed(() => {
        if (!props.state.show) return '光屏';
        return props.state.last.value ? lightNames[props.state.last.value] : '无光';
    });
    const description = computed(() => {
        if (props.kind === 'filter')
            return lightNames[props.data.source] + '经过滤片，' + screenLabel.value;
        const target = props.data.goals[Math.min(props.state.index, props.data.goals.length - 1)];
        return (
            '光线偏转' +
            angle.value +
            '度' +
            (props.state.free ? '' : '，目标偏转' + target * 15 + '度')
        );
    });
    const opticsAction = {
        point(i) {
            const theta = (i * Math.PI) / 12;
            return { cx: 280 + 220 * Math.sin(theta), cy: 282 - 220 * Math.cos(theta) };
        }
    };
</script>
<style scoped lang="scss">
    @media (prefers-reduced-motion: no-preference) {
        .beam {
            stroke-dasharray: 400;
            animation: light-on 0.48s ease-out;
        }
    }
    @keyframes light-on {
        from {
            stroke-dashoffset: 400;
        }
        to {
            stroke-dashoffset: 0;
        }
    }
</style>
