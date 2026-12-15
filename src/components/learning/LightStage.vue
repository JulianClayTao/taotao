<template>
    <!-- 灯具朝向舞台中央，可在预测时遮住结果。 -->
    <div
        class="stage"
        :class="{ dark: hidden || lights === 0 || lights === 4 }"
        :style="{ '--mix': beam }"
    >
        <div
            v-for="(light, i) in lamps"
            :key="light"
            :class="{ on: lights & light }"
            :style="{ '--light': colors[light], '--angle': (i - 1) * 25 + 'deg' }"
        ></div>
        <strong>{{ lightLabel }}</strong>
    </div>
</template>
<script setup>
    import { computed } from 'vue';

    import { lamps, colors, lightNames } from '@/config/lightLab';

    const props = defineProps({ lights: { type: Number, required: true }, hidden: Boolean });
    const beam = computed(() => (props.hidden ? '#4f577a' : colors[props.lights]));
    const lightLabel = computed(() => (props.hidden ? '？' : lightNames[props.lights]));
</script>
<style scoped lang="scss">
    .stage {
        &.dark strong {
            color: white;
            text-shadow: 0 1px 4px #111;
        }
        position: relative;
        width: min(94cqw, 126cqh);
        aspect-ratio: 1.3;
        display: flex;
        justify-content: center;
        align-items: end;
        > div {
            position: absolute;
            bottom: 19%;
            height: 74%;
            width: 24%;
            transform-origin: 50% 100%;
            transform: rotate(var(--angle));
            &::before {
                content: '';
                display: block;
                width: 44%;
                height: 16%;
                margin: auto;
                border-radius: 25%;
                background: linear-gradient(#6176a4, #303756);
                border-bottom: 6px solid var(--light);
            }
            &.on::after {
                content: '';
                display: block;
                height: 85%;
                clip-path: polygon(29% 0, 71% 0, 100% 100%, 0 100%);
                background: linear-gradient(var(--light), transparent);
                opacity: 0.84;
            }
            &:not(.on) {
                opacity: 0.4;
            }
        }
        strong {
            position: relative;
            display: grid;
            place-items: center;
            width: 53%;
            height: 32%;
            border-radius: 50%;
            color: #22203b;
            background: var(--mix);
            box-shadow: 0 0 28px var(--mix);
            font-size: clamp(15px, 6cqh, 34px);
            text-shadow: 0 1px 3px white;
        }
    }
</style>
