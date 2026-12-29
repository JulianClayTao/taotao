<template>
    <!-- 保留真实地址和原生链接操作，普通激活在短促的按键反馈后进入目录 -->
    <RouterLink
        ref="link"
        :to="to"
        class="entrance"
        :class="[kind, { launching: pending, receiving }]"
        @click.capture="entryAction.open($event, to, kind)"
    >
        <span>{{ label }}</span>
        <Right data-entry-point aria-hidden="true" />
    </RouterLink>

    <!-- 返回信号跨页使用视口坐标，终点跟随真实入口上的箭头 -->
    <Teleport to="body">
        <ExhibitSignal
            v-if="returnTarget && returnTrip?.origin"
            class="return-signal"
            :origin="returnTrip.origin"
            :area="returnTarget"
            :kind="kind"
            :hue="returnHue"
            @arrived="receiving = true"
            @complete="returnAction.clear"
        />
    </Teleport>
</template>
<script setup>
    import { ref, watch, onMounted, shallowRef } from 'vue';
    import { Right } from '@element-plus/icons-vue';

    import ExhibitSignal from './ExhibitSignal.vue';

    import { useEntryPassage } from '@/hooks/useEntryPassage';

    const props = defineProps({
        kind: { type: String, required: true },
        label: { type: String, required: true },
        to: { type: String, required: true },
        active: Boolean,
        returnTrip: { type: Object, default: null }
    });
    const link = ref(null);
    const returnTarget = shallowRef(null);
    const receiving = ref(false);
    const returnHue = ref('');
    const entryAction = useEntryPassage();
    const { pending } = entryAction;

    watch(
        () => props.active,
        (active) => {
            if (!active) {
                entryAction.cancel();
                returnAction.clear();
            }
        }
    );
    onMounted(() => {
        if (!props.active || props.returnTrip?.kind !== props.kind) return;
        const entrance = link.value.$el;
        entrance.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
        if (props.returnTrip.keyboard) entrance.focus({ preventScroll: true });
        if (!props.returnTrip.origin) return;
        returnHue.value = getComputedStyle(entrance).getPropertyValue('--hue').trim();
        returnTarget.value = entrance.querySelector('[data-entry-point]');
    });

    const returnAction = {
        clear() {
            returnTarget.value = null;
            receiving.value = false;
        }
    };
</script>
<style scoped lang="scss">
    .entrance {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 20px;
        padding: 0 24px;
        min-height: clamp(46px, 6.1vh, 57px);
        border-radius: 12px;
        background: var(--accent);
        color: white;
        text-decoration: none;
        box-shadow: 0 7px 16px color-mix(in srgb, var(--accent) 21%, transparent);
        font-size: clamp(16px, 1.15vw, 19px);
        font-weight: 700;
        white-space: nowrap;
        svg {
            width: 1.18em;
            stroke: currentColor;
            stroke-width: 30;
        }
        &:hover,
        &:focus-visible {
            background: color-mix(in srgb, var(--accent) 88%, black);
        }
        @media (prefers-reduced-motion: no-preference) {
            svg {
                transition: transform 180ms ease;
            }
            &:hover svg,
            &:focus-visible svg {
                transform: translateX(4px);
            }
            &.launching,
            &:active {
                transform: translateY(2px);
            }
            &.receiving {
                animation: key-rim 350ms ease-out;
            }
        }
        @media (max-width: 760px) {
            padding: 0 clamp(10px, 4vw, 16px);
            min-height: 43px;
            font-size: 15px;
            gap: 9px;
            border-radius: 10px;
        }
    }
    @keyframes key-rim {
        0% {
            box-shadow: 0 0 0 0 var(--accent);
        }
        100% {
            box-shadow: 0 0 0 10px transparent;
        }
    }
</style>
