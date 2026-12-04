<template>
    <!-- 三维棋台和无 WebGL 时的可操作棋盘 -->
    <div class="table-viewport">
        <div ref="host" class="canvas-host" :aria-label="game.name + '三维对局区'"></div>
        <button
            v-if="!failed"
            class="view-reset"
            title="拖动桌面可环视，点此复位"
            @click="renderAction.reset"
            >复位视角</button
        >
        <div
            v-if="failed && snapshot"
            class="flat-board"
            :style="{ gridTemplateColumns: 'repeat(' + snapshot.cols + ',1fr)' }"
        >
            <button
                v-for="(piece, i) in snapshot.board"
                :key="i"
                :aria-label="i + 1 + ' ' + (piece?.label || '空位')"
                :class="{ lit: targets.includes(i), opponent: piece?.side === 1 }"
                @click="emit('pick', i)"
                >{{ piece?.label || '·' }}</button
            >
        </div>
    </div>
</template>

<script setup>
    import { ref, watch, onMounted, onBeforeUnmount } from 'vue';

    import { createTableScene } from '@/services/games/tableScene';

    const props = defineProps({
        game: { type: Object, required: true },
        snapshot: Object,
        targets: { type: Array, required: true },
        cue: Object,
        playable: Array,
        selected: [Number, String]
    });
    const host = ref(null),
        failed = ref(false);
    let scene;
    const emit = defineEmits(['pick', 'seats', 'card', 'ready']);
    watch(
        () => [props.snapshot, props.targets, props.selected, props.playable],
        () => renderAction.sync()
    );
    watch(
        () => props.cue,
        (cue) => scene?.showCue(cue)
    );
    onMounted(() => {
        try {
            scene = createTableScene(
                host.value,
                props.game,
                (i) => emit('pick', i),
                (points) => emit('seats', points),
                (card) => emit('card', card)
            );
            renderAction.sync();
            emit('ready');
        } catch (error) {
            console.warn('三维棋台初始化失败', error);
            failed.value = true;
        }
    });
    onBeforeUnmount(() => scene?.dispose());
    const renderAction = {
        reset() {
            scene?.resetView();
        },

        sync() {
            scene?.update(props.snapshot, props.targets, props.selected, props.playable);
        }
    };
</script>

<style scoped lang="scss">
    .table-viewport {
        height: 100%;
        width: 100%;
        position: relative;
        .view-reset {
            position: absolute;
            right: 10px;
            bottom: 10px;
            z-index: 2;
            padding: 4px 8px;
            font-size: 11px;
            background: #142028db;
        }
        .canvas-host {
            position: absolute;
            inset: 0;
            touch-action: pan-y;
            cursor: grab;
            &:active {
                cursor: grabbing;
            }
            :deep(canvas) {
                width: 100%;
                height: 100%;
                display: block;
            }
        }
        .flat-board {
            position: absolute;
            inset: 4%;
            display: grid;
            gap: 1px;
            button {
                color: var(--ui-text);
                background: #343e42;
                min-width: 0;
                padding: 0;
                border: 1px solid #657978;
                &.lit {
                    border-color: var(--game-ink);
                }
                &.opponent {
                    color: #f7bc91;
                }
            }
        }
    }
</style>
