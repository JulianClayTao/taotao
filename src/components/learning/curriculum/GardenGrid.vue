<template>
    <!-- 方格与作品展共用同一张地图，缩略图没有可点击控件 -->
    <div class="orchard" :class="{ editable }" :style="{ '--cols': width, '--rows': height }">
        <component
            v-for="(digit, i) in code"
            :key="i"
            :is="editable ? 'button' : 'div'"
            :class="'kind' + digit"
            :aria-label="editable ? '第 ' + (i + 1) + ' 格，' + plots[digit] : undefined"
            @click="editable && emit('place', i)"
        >
            <svg viewBox="0 0 80 80" aria-hidden="true">
                <template v-if="digit === '1'">
                    <path d="M40 69V39" stroke="#237346" stroke-width="6" />
                    <path
                        d="M40 60Q9 64 15 45Q28 42 40 60M40 70Q68 69 66 49Q50 48 40 70"
                        fill="#258e5b"
                    />
                    <g transform="translate(40 29)">
                        <ellipse
                            v-for="n in 6"
                            :key="n"
                            cy="-14"
                            rx="9"
                            ry="13"
                            :transform="'rotate(' + n * 60 + ')'"
                            fill="#fc6b58"
                            stroke="#bf4434"
                            stroke-width="1.4"
                        />
                        <circle r="11" fill="#ffe67a" stroke="#c46727" stroke-width="2" />
                    </g>
                </template>
                <template v-else-if="digit === '2'">
                    <ellipse cx="40" cy="69" rx="21" ry="5" fill="#249072" opacity=".3" />
                    <path d="M40 69V40" stroke="#965a37" stroke-width="10" stroke-linecap="round" />
                    <path
                        d="M40 5Q64 5 65 30C83 54 57 65 40 55C21 65 2 49 16 30Q19 6 40 5"
                        fill="#17916b"
                        stroke="#12694c"
                        stroke-width="3"
                    />
                    <path
                        d="M25 27Q30 14 42 15"
                        stroke="#72d898"
                        stroke-width="7"
                        stroke-linecap="round"
                        fill="none"
                    />
                </template>
                <template v-else-if="digit === '3'">
                    <path
                        d="M6 39Q6 5 48 13Q77 15 74 45Q71 68 33 66Q6 65 6 39"
                        fill="#4eb9e6"
                        stroke="#2189ba"
                        stroke-width="3"
                    />
                    <path
                        d="M16 32Q26 39 36 32M34 52Q45 59 58 52"
                        stroke="#e5fbff"
                        stroke-width="5"
                        stroke-linecap="round"
                        fill="none"
                    />
                    <path d="M56 24L70 18A15 15 0 1 0 70 30Z" fill="#329962" />
                </template>
                <path
                    v-else
                    d="M25 43l10 9 2-24 5 23 11-15"
                    fill="none"
                    stroke="#83b759"
                    stroke-width="5"
                    stroke-linecap="round"
                />
            </svg>
        </component>
    </div>
</template>
<script setup>
    import { plots } from '@/utils/learning/garden';

    defineProps({
        code: { type: String, required: true },
        width: Number,
        height: Number,
        editable: Boolean
    });
    const emit = defineEmits(['place']);
</script>
<style scoped lang="scss">
    .orchard.orchard {
        display: grid;
        grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
        grid-template-rows: repeat(var(--rows), minmax(0, 1fr));
        width: 100%;
        height: 100%;
        gap: 3px;
        > div,
        button {
            padding: 0;
            min-width: 0;
            min-height: 0;
            border: 0;
            border-radius: 14%;
            box-shadow: inset 0 -3px #549d432d;
            svg {
                width: 100%;
                height: 100%;
                display: block;
            }
            &.kind0 {
                background: #e1f2c5;
            }
            &.kind1 {
                background: #ffedbc;
            }
            &.kind2 {
                background: #b1e5b9;
            }
            &.kind3 {
                background: #c5f2ff;
            }
        }
        &.editable button {
            cursor: pointer;
            &:hover,
            &:focus-visible {
                outline: 3px solid #137361;
                outline-offset: -3px;
            }
            &:active {
                transform: scale(0.93);
            }
        }
    }
</style>
