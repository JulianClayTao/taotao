<template>
    <!-- 开关电路与导电实验共用电池和灯泡，插槽用于放置待测材料。 -->
    <svg viewBox="0 0 400 260" aria-hidden="true">
        <path
            v-for="wire in wires"
            :key="wire.path"
            :d="wire.path"
            class="wire"
            :class="{ live: wire.on }"
        />
        <g transform="translate(200 223)">
            <rect x="45" y="-9" width="12" height="18" rx="3" fill="#b5c4d1" />
            <rect x="-49" y="-19" width="98" height="38" rx="9" fill="#37afac" />
            <path d="M14 -19H41Q49 -19 49 -11V11Q49 19 41 19H14Z" fill="#f5b753" />
            <path
                d="M-40 -13H38"
                fill="none"
                stroke="#fffa"
                stroke-width="3"
                stroke-linecap="round"
            />
            <path d="M-39 2H-25 M25 2H39 M32 -5V9" stroke="white" stroke-width="3" />
            <text
                x="-5"
                y="6"
                fill="#123448"
                text-anchor="middle"
                font-weight="bold"
                font-size="12"
            >
                电池
            </text>
        </g>
        <g
            v-for="(y, i) in lampY"
            :key="y"
            :class="{ shining: lit & (1 << i) }"
            :transform="'translate(278 ' + y + ')'"
        >
            <g class="glow">
                <circle r="48" fill="#ffe164" opacity=".16" />
                <circle r="36" fill="#ffee9e" opacity=".23" />
                <path
                    v-for="n in 7"
                    :key="n"
                    :transform="'rotate(' + (n - 4) * 36 + ')'"
                    d="M0 -36V-43"
                    stroke="#fff3a6"
                    stroke-width="4"
                    stroke-linecap="round"
                />
            </g>
            <path
                d="M-12 20Q-12 15-19 9A26 26 0 1 1 19 9Q12 15 12 20Z"
                class="bulb"
                stroke-width="2.5"
            />
            <path
                d="M-17 -11Q-14 -18-8 -19"
                fill="none"
                stroke="white"
                stroke-width="4"
                stroke-linecap="round"
            />
            <g fill="#343346">
                <circle cx="-9" cy="-3" r="2.4" />
                <circle cx="9" cy="-3" r="2.4" />
            </g>
            <path
                :d="lit & (1 << i) ? 'M-5 3Q0 11 5 3' : 'M-4 6H4'"
                stroke="#343346"
                fill="none"
                stroke-width="2.2"
                stroke-linecap="round"
            />
            <rect x="-14" y="17" width="28" height="19" rx="6" fill="#b4c7de" />
            <path d="M-11 23H11M-11 29H11" stroke="#556387" stroke-width="3" />
        </g>
        <slot />
    </svg>
</template>
<script setup>
    defineProps({
        wires: { type: Array, required: true },
        lampY: { type: Array, required: true },
        lit: { type: Number, required: true }
    });
</script>
<style scoped lang="scss">
    svg {
        display: block;
        width: 100%;
        .wire {
            stroke: #a3b6d5;
            stroke-linejoin: round;
            stroke-width: 5;
            fill: none;
            &.live {
                stroke: #ffd666;
            }
        }
        .bulb {
            fill: #a1b4d3;
            stroke: #cedcee;
        }
        .glow {
            opacity: 0;
        }
        .shining {
            .bulb {
                fill: #ffe066;
                stroke: #fff3b2;
            }
            .glow {
                opacity: 1;
            }
        }
    }
</style>
