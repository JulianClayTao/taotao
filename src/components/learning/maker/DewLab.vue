<template>
    <!-- 每帧从同一片叶子出发，落点与体积跟随合流结果 -->
    <div class="leaf" :style="{ '--x': width, '--y': data.grid.length }">
        <div v-for="(cell, i) in cells" :key="i" class="place" :class="{ flower: cell === 'F' }">
            <svg viewBox="0 0 80 80" aria-hidden="true">
                <g v-if="cell === '#'">
                    <path
                        d="M6 58L13 27L41 14L68 28L73 53L59 65H24Z"
                        fill="#758b91"
                        stroke="#40596a"
                        stroke-width="3"
                    />
                    <path d="M15 30L42 18L65 30L45 42L20 47Z" fill="#c0d3cc" />
                    <path d="M45 42L65 30L70 52L57 61Z" fill="#567382" />
                </g>
                <g v-else-if="cell === 'F'">
                    <circle
                        v-for="n in 6"
                        :key="n"
                        :transform="'rotate(' + n * 60 + ' 40 40)'"
                        cx="40"
                        cy="18"
                        r="15"
                        fill="#fff2d3"
                        stroke="#f59c69"
                        stroke-width="3"
                    />
                    <circle cx="40" cy="40" r="17" fill="#ffb14f" />
                </g>
                <path v-else d="M14 58Q54 51 64 14Q67 52 14 58" fill="#a9dc75" />
            </svg>
        </div>
        <div
            v-for="drop in drops"
            :key="drop.key"
            class="drop"
            :style="{ '--left': drop.pos % width, '--top': Math.floor(drop.pos / width) }"
        >
            <svg
                viewBox="0 0 80 80"
                role="img"
                :aria-label="drop.pos + 1 + '号格，' + drop.size + '份水'"
            >
                <circle
                    cx="40"
                    cy="42"
                    :r="20 + drop.size * 2.5"
                    stroke="#146c96"
                    stroke-width="3"
                    fill="#43c0ef"
                />
                <path
                    d="M25 38Q28 28 37 27"
                    stroke="#e4ffff"
                    stroke-width="6"
                    fill="none"
                    stroke-linecap="round"
                />
                <text x="41" y="53" font-size="28" text-anchor="middle" fill="#093e60">
                    {{ drop.size }}
                </text>
            </svg>
        </div>
    </div>
</template>
<script setup>
    import { computed } from 'vue';

    import { beads } from '@/utils/learning/maker/hydraulics';

    const props = defineProps({
        kind: String,
        data: Object,
        state: Object,
        frame: Object,
        cursor: Number
    });
    const width = props.data.grid[0].length;
    const cells = props.data.grid.join('');
    const start = beads(props.data.grid);
    const drops = computed(() => props.frame?.points || start);
</script>
<style scoped lang="scss">
    .leaf {
        position: relative;
        display: grid;
        width: min(96cqw, calc(96cqh * var(--x) / var(--y)));
        aspect-ratio: var(--x) / var(--y);
        grid-template: repeat(var(--y), minmax(0, 1fr)) / repeat(var(--x), minmax(0, 1fr));
        background: #65ae71;
        border-radius: 8%;
        box-shadow: 0 3px 0 #3c8d6a;
        .place {
            background: #8bce77;
            border: 1px solid #c4e891;
            border-radius: 24%;
            &.flower {
                background: #ffd576;
            }
        }
        .drop {
            position: absolute;
            width: calc(100% / var(--x));
            height: calc(100% / var(--y));
            left: 0;
            top: 0;
            transform: translate(calc(100% * var(--left)), calc(100% * var(--top)));
            @media (prefers-reduced-motion: no-preference) {
                transition: transform 0.38s ease-in-out;
            }
        }
    }
</style>
