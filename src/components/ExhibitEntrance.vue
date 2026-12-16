<template>
    <!-- 保留真实地址和原生链接操作，普通激活在短促的按键反馈后进入目录 -->
    <RouterLink
        ref="link"
        :to="to"
        class="entrance"
        :class="[kind, { launching: pending, modeled, receiving }]"
        @click.capture="entryAction.open($event, to, kind)"
    >
        <span class="caption">{{ label }}</span
        ><i data-entry-point aria-hidden="true">↗</i>
        <b class="track" aria-hidden="true"></b>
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

    import ExhibitSignal from './ExhibitSignal.vue';

    import { useEntryPassage } from '@/hooks/useEntryPassage';

    const props = defineProps({
        kind: { type: String, required: true },
        label: { type: String, required: true },
        to: { type: String, required: true },
        modeled: Boolean,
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
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: space-between;
        gap: 23px;
        min-height: 47px;
        padding: 10px 17px;
        border-radius: 6px;
        color: #0b252a;
        background: var(--hue);
        box-shadow: 0 3px #101a25;
        font-weight: 750;
        line-height: 1.4;
        white-space: nowrap;
        &::before {
            content: '';
            position: absolute;
            inset: -3px;
            border: 1px solid var(--hue);
            border-radius: 7px;
            opacity: 0;
            pointer-events: none;
        }
        &.tools::before {
            mask-image: linear-gradient(90deg, black 0 20%, transparent 20% 80%, black 80%);
        }
        &.learn {
            border-radius: 36px;
            padding-inline: 22px;
            color: #273c36;
            font-size: 18px;
            &::before {
                border: 2px solid #26806a;
                border-radius: inherit;
            }
        }
        &.games::before {
            border-color: #e3aafa;
            box-shadow:
                -2px 1px #6de1dd,
                2px -1px #e28dca;
        }
        i {
            font: normal 21px/1 sans-serif;
        }
        .caption,
        i {
            transition: transform 130ms ease-out;
        }
        &.modeled {
            background: transparent;
            box-shadow: none;
            .caption {
                transform: translate(-1px, -2px);
            }
            i {
                visibility: hidden;
            }
        }
        .track {
            position: absolute;
            left: 12px;
            right: 13px;
            bottom: 5px;
            height: 3px;
            border-radius: 2px;
            opacity: 0.65;
            background: #18333b3b;
            overflow: hidden;
            &::after {
                content: '';
                position: absolute;
                inset: 0;
                transform: scaleX(0.12);
                transform-origin: left;
                background: linear-gradient(90deg, #217677, #f6ffe6);
                transition: transform 260ms ease-out;
            }
        }
        &.learn .track {
            inset-inline: 23px;
            &::after {
                background: linear-gradient(90deg, #ca802f, #fff5bf);
            }
        }
        &.games .track {
            transform: skewX(-24deg);
            mask-image: repeating-linear-gradient(90deg, black 0 11px, transparent 11px 14px);
            &::after {
                background: linear-gradient(90deg, #9057af, #f9d0fb 64%, #e4fff8);
            }
        }
        &:is(:hover, :focus-visible) {
            .track {
                opacity: 1;
                &::after {
                    transform: scaleX(0.66);
                }
            }
            i {
                transform: translate(2px, -2px);
            }
        }
        &:is(:active, .launching, .receiving) {
            .caption {
                transform: translateY(1px);
            }
            .track {
                opacity: 1;
                &::after {
                    transform: scaleX(1);
                    transition-duration: 140ms;
                }
            }
            i {
                transform: translate(4px, -4px);
            }
        }
        &.launching::before,
        &.receiving::before {
            animation: key-rim 240ms ease-out both;
        }
        @media (prefers-reduced-motion: reduce) {
            .track::after,
            .caption,
            i {
                transition: none;
            }
        }
    }
    @keyframes key-rim {
        0% {
            opacity: 0.9;
            transform: scale(0.98);
        }
        60% {
            opacity: 0.85;
        }
        100% {
            opacity: 0;
            transform: scale(1.13, 1.28);
        }
    }
</style>
