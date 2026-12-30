<template>
    <!-- 采粉与送粉必须是两朵同种花，花形与颜色都可区分 -->
    <div v-if="kind === 'bee'" class="meadow">
        <svg viewBox="0 0 600 420" preserveAspectRatio="none" aria-hidden="true">
            <circle cx="68" cy="69" r="38" fill="#ffda72" />
            <path d="M357 60Q340 38 386 35Q404-9 447 35Q487 31 478 60Z" fill="#fff" />
            <path d="M0 179Q86 92 296 158T600 122V420H0Z" fill="#94d6a2" />
            <path d="M0 197Q78 119 298 218T600 159V420H0Z" fill="#63bb84" />
            <path d="M0 315Q176 218 301 305T600 269V420H0Z" fill="#acdb83" />
        </svg>
        <div class="garden">
            <button
                v-for="n in 6"
                :key="n"
                class="spot"
                :aria-label="flowers[(n - 1) % 3] + n"
                :disabled="state.won"
                :style="fieldAction.flower(n - 1)"
                @click="emit('act', n - 1)"
            >
                <svg viewBox="0 0 100 118" aria-hidden="true">
                    <ellipse cx="50" cy="109" rx="29" ry="5" fill="#275f4933" />
                    <path
                        d="M50 109V46M50 98Q42 74 17 78Q18 96 50 98M50 91Q61 65 84 69Q78 89 50 91"
                        fill="#45965a"
                        stroke="#246d49"
                        stroke-width="5"
                        stroke-linejoin="round"
                    />
                    <FlowerFace :type="(n - 1) % 3" :class="{ picked: state.from === n - 1 }" />
                </svg>
            </button>
            <div class="bee" :style="bee">
                <TrialBadge kind="bee" />
                <i v-if="state.from !== -1" />
            </div>
        </div>
    </div>

    <!-- 风袋下游方向与来风相反 -->
    <div v-else-if="kind === 'wind'" class="compass">
        <svg viewBox="0 0 400 400" aria-hidden="true">
            <circle cx="200" cy="200" r="147" fill="#fffdf2" stroke="#5dacb2" stroke-width="12" />
            <path
                d="M58 200H342M200 58V342"
                stroke="#aec9c2"
                stroke-width="3"
                stroke-dasharray="7 8"
            />
            <path d="M110 110L290 290M110 290L290 110" stroke="#dbeae2" stroke-width="5" />
            <g :style="{ transform: 'rotate(' + windAngle + 'deg)' }" class="ribbon">
                <path
                    d="M95 160h55M74 196h82M102 243h49"
                    stroke="#429ab0"
                    stroke-width="10"
                    stroke-linecap="round"
                />
                <path
                    d="M200 166Q248 143 321 198V232Q239 205 200 234Z"
                    fill="#eb7147"
                    stroke="#b44c34"
                    stroke-width="4"
                />
                <path d="M228 160V223L248 221V163ZM271 169V222L289 227V178Z" fill="#fff6d5" />
                <path d="M201 166V235" stroke="#50637a" stroke-width="11" />
            </g>
            <circle cx="200" cy="200" r="15" fill="#ffa033" stroke="#a24f29" stroke-width="4" />
        </svg>
        <button
            v-for="(label, i) in winds"
            :key="label"
            :disabled="state.won"
            :aria-label="label + '风'"
            @click="emit('act', i)"
            >{{ label }}</button
        >
    </div>

    <!-- 从北半球常用示意方向观察一个朔望月的八个位置 -->
    <div v-else class="sky">
        <svg viewBox="0 0 520 320" aria-hidden="true">
            <circle
                v-for="i in 47"
                :key="i"
                :cx="(i * 289) % 520"
                :cy="(i * i * 41) % 320"
                :r="1 + (i % 3)"
                fill="#fff4bd"
                :opacity="0.5 + (i % 4) * 0.15"
            />
            <circle cx="260" cy="157" r="140" fill="#fff3b9" opacity=".08" />
            <circle cx="260" cy="157" r="116" fill="#263451" stroke="#8199c5" stroke-width="3" />
            <path :d="phase" fill="#fff2ab" />
            <g fill="#6b678e" opacity=".2">
                <circle cx="192" cy="129" r="28" />
                <circle cx="294" cy="225" r="22" />
                <circle cx="283" cy="93" r="13" />
                <circle cx="330" cy="155" r="31" />
                <circle cx="225" cy="202" r="12" />
            </g>
        </svg>
        <div class="controls">
            <button :disabled="state.won" @click="emit('act', -1)">上一相</button>
            <button class="sunny" :disabled="state.won" @click="emit('act', 0)">选这一相</button>
            <button :disabled="state.won" @click="emit('act', 1)">下一相</button>
        </div>
    </div>
</template>
<script setup>
    import { computed } from 'vue';

    import FlowerFace from './FlowerFace.vue';
    import TrialBadge from './TrialBadge.vue';

    import { winds, flowers } from '@/config/maker/tasks';

    const props = defineProps({ kind: String, state: Object, data: Array });
    const emit = defineEmits(['act']);
    const bee = computed(() => {
        if (props.state.place === -1) return { left: '33%', top: '16%' };
        return fieldAction.flower(props.state.place);
    });
    const windAngle = computed(() => {
        const i = Math.min(props.state.index, props.data.length - 1);
        return (props.data[i] + 1) * 90;
    });
    const phase = computed(() => {
        const n = props.state.value;
        if (n === 0) return '';
        const edge = n <= 4 ? 1 : 0;
        const radius = Math.abs(116 * Math.cos((n * Math.PI) / 4));
        const inner = n === 1 || n === 7 ? 1 - edge : edge;
        const end = radius < 1 ? 'L260 41' : 'A' + radius + ' 116 0 0 ' + inner + ' 260 41';
        return 'M260 41A116 116 0 0 ' + edge + ' 260 273' + end + 'Z';
    });

    const fieldAction = {
        flower(i) {
            const col = (i + Math.floor(i / 3) + 1) % 3;
            return { left: 17 + 33 * col + '%', top: (i < 3 ? 34 : 76) + '%' };
        }
    };
</script>
<style scoped lang="scss">
    .meadow,
    .sky {
        position: relative;
        width: 100%;
        height: 100%;
        > svg {
            width: 100%;
            height: 100%;
            display: block;
        }
    }
    .garden {
        position: absolute;
        inset: 0;
        .spot,
        .bee {
            position: absolute;
            width: min(29cqw, 39cqh);
            transform: translate(-50%, -50%);
            svg {
                width: 100%;
                display: block;
            }
        }
        button.spot {
            border: none;
            padding: 0;
            background: none;
            cursor: pointer;
            touch-action: manipulation;
            &:hover,
            &:focus-visible {
                background: transparent;
                filter: brightness(1.08);
            }
            &:focus-visible {
                outline: 2px dashed #21564a;
            }
            .picked {
                opacity: 0.7;
            }
        }
        .bee {
            pointer-events: none;
            width: min(20cqw, 25cqh);
            transform: translate(-40%, -75%);
            transition:
                left 0.42s,
                top 0.42s;
            i {
                position: absolute;
                right: 19%;
                bottom: 8%;
                width: 22%;
                aspect-ratio: 1;
                border-radius: 50%;
                background: #ffda39;
                box-shadow: 0 0 0 2px #c97519;
            }
        }
    }
    .compass {
        position: relative;
        width: min(99cqw, 99cqh);
        aspect-ratio: 1;
        svg {
            width: 100%;
            height: 100%;
        }
        .ribbon {
            transform-origin: 200px 200px;
            transition: transform 0.35s;
        }
        button {
            position: absolute;
            min-height: 30px;
            width: clamp(30px, 15cqh, 60px);
            height: clamp(30px, 15cqh, 60px);
            padding: 0;
            font-size: clamp(15px, 6cqh, 24px);
            &:nth-child(2) {
                top: 0;
                left: 50%;
                transform: translateX(-50%);
            }
            &:nth-child(3) {
                right: 0;
                top: 50%;
                transform: translateY(-50%);
            }
            &:nth-child(4) {
                bottom: 0;
                left: 50%;
                transform: translateX(-50%);
            }
            &:nth-child(5) {
                left: 0;
                top: 50%;
                transform: translateY(-50%);
            }
        }
    }
    .sky {
        display: grid;
        grid-template-rows: minmax(0, 1fr) auto;
        .controls {
            display: flex;
            gap: 6px;
            justify-content: center;
            padding: 5px;
            button {
                font-size: clamp(13px, 3.4cqw, 18px);
                min-height: 32px;
                padding: 6px 9px;
            }
        }
    }
    @media (prefers-reduced-motion: reduce) {
        .garden .bee,
        .compass .ribbon {
            transition: none;
        }
    }
</style>
