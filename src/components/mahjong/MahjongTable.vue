<template>
    <!-- 玩家座位视角、各家方位和动作提示 -->
    <div class="table">
        <div ref="surface" class="surface" role="img" aria-label="四人三维麻将牌桌"></div>
        <span
            v-for="(name, seat) in SEATS"
            :key="name"
            :class="['seat', 's' + seat, { active: round?.actor === seat }]"
        >
            {{ name }} <b v-if="round?.dealer === seat">庄</b>
        </span>
        <div v-if="error" class="notice" role="alert">{{ error }}</div>
        <div
            v-if="effect"
            :key="round.number + '-' + round.event.id"
            :class="['effect', round.event.kind]"
            aria-hidden="true"
        >
            <small>{{ SEATS[round.event.seat] }}</small
            ><strong>{{ effect }}</strong>
        </div>
    </div>
</template>
<script setup>
    import { ref, watch, computed, onMounted, onBeforeUnmount } from 'vue';

    import { SEATS } from '@/utils/mahjong/tiles';
    import { createTable } from '@/services/mahjong/tableScene';

    const props = defineProps({
        round: { type: Object, default: null },
        art: { type: Array, required: true },
        selected: { type: Number, default: null }
    });
    const surface = ref(null);
    const error = ref('');
    let table;
    const emit = defineEmits(['pick']);
    const effect = computed(() => {
        const e = props.round?.event;
        if (!e) return '';
        if (e.kind === 'win') return props.round.result.source === null ? '自摸' : '胡';
        if (e.kind === 'kong') return '杠';
        if (e.kind === 'pong') return '碰';
        if (e.kind === 'drawEnd') return '流局';
        return '';
    });
    watch(
        () => [props.round, props.selected],
        () => table?.update(props.round, props.selected)
    );
    onMounted(() => {
        try {
            table = createTable(surface.value, props.art, (tile) => emit('pick', tile));
            table.update(props.round, props.selected);
        } catch {
            error.value = '此设备无法绘制 3D 牌桌，可用下方手牌继续对局。';
        }
    });
    onBeforeUnmount(() => table?.dispose());
</script>
<style scoped lang="scss">
    .table {
        position: relative;
        container-type: inline-size;
        min-height: 0;
        height: 100%;
        overflow: hidden;
        background: var(--ui-backdrop);
        .surface {
            position: absolute;
            inset: 0;
            background:
                linear-gradient(rgb(6 17 26 / 22%), rgb(6 17 26 / 12%) 55%, rgb(6 17 26 / 26%)),
                url('@/assets/mahjong/arcadeHall.webp') 18% top / cover no-repeat;
            :deep(canvas) {
                display: block;
            }
        }
        .seat {
            position: absolute;
            padding: 3px 9px;
            border: 1px solid var(--ui-line);
            border-radius: 3px;
            background: var(--ui-panel);
            color: var(--ui-muted);
            box-shadow: inset 0 -2px var(--ui-base);
            font-size: 12px;
            pointer-events: none;
            &.active {
                border-color: var(--ui-accent);
                background: var(--ui-selected);
                color: var(--ui-accent);
            }
            b {
                color: var(--ui-contact);
            }
        }
        .s0 {
            bottom: 1%;
            left: 50%;
            transform: translateX(-50%);
        }
        .s1 {
            right: 1%;
            top: 48%;
        }
        .s2 {
            top: clamp(20%, 9cqw, 32%);
            left: 50%;
            transform: translate(-50%, -100%);
        }
        .s3 {
            left: 1%;
            top: 48%;
        }
        .notice,
        .effect {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: var(--ui-panel);
            padding: 10px;
            border-radius: 9px;
            color: var(--ui-text);
        }
        .effect {
            pointer-events: none;
            display: grid;
            justify-items: center;
            min-width: 74px;
            background: radial-gradient(ellipse, var(--ui-selected), transparent 75%);
            animation: seal 1.6s both;
            small {
                font-size: 12px;
            }
            strong {
                font:
                    bold clamp(32px, 5vw, 62px) KaiTi,
                    serif;
                color: var(--ui-accent);
                text-shadow: 1px 3px var(--ui-base);
            }
            &.win {
                strong {
                    color: var(--ui-contact);
                }
            }
        }
    }
    @keyframes seal {
        0% {
            opacity: 0;
            transform: translate(-50%, -50%) scale(1.7);
        }
        18%,
        70% {
            opacity: 1;
            transform: translate(-50%, -50%) scale(1);
        }
        100% {
            opacity: 0;
        }
    }
    @media (prefers-reduced-motion: reduce) {
        .table .effect {
            animation: none;
        }
    }
</style>
