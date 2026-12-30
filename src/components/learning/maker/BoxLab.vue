<template>
    <!-- 纸样坐标与打印模板一致，固定格保留编号 -->
    <div class="bench-box">
        <!-- 收集到的纸样才亮起，未发现的留给孩子尝试 -->
        <div v-if="album" class="album" aria-label="我的展开图">
            <span
                v-for="(net, index) in boxNets"
                :key="net.id"
                :class="{ current: net.id === pattern }"
            >
                <svg
                    v-if="shelf.done.includes(net.id)"
                    viewBox="-.4 -.6 5.8 5.2"
                    role="img"
                    :aria-label="'已发现纸样 ' + (index + 1)"
                >
                    <rect
                        v-for="pos in net.cells"
                        :key="pos"
                        :x="pos % 5"
                        :y="Math.floor(pos / 5)"
                        width=".94"
                        height=".94"
                        rx=".14"
                        fill="currentColor"
                    />
                </svg>
                <template v-else>?</template>
            </span>
            <strong>{{ shelf.done.length }}/11</strong>
        </div>
        <div v-else class="paper">
            <button
                v-for="(on, i) in state.values"
                :key="i"
                class="spot"
                :class="{ bad: frame?.error && faces.some((f) => f.pos === i && f.duplicate) }"
                :data-action="i"
                :aria-pressed="!!on"
                :aria-label="'纸样第' + (i + 1) + '格'"
                :disabled="state.won || (!state.free && data.base.includes(i))"
                @click="emit('act', i)"
                >{{ i + 1 }}</button
            >
        </div>

        <!-- 编号跟着纸面翻折，预览仅显示整边相连的部分 -->
        <div class="model">
            <small v-if="!faces.length">点方格画纸样</small>
            <small v-else-if="faces.length < state.values.filter(Boolean).length"
                >还有格子没连上</small
            >
            <svg
                v-else
                :viewBox="model.view"
                role="img"
                :aria-label="side < 4 ? '从上方看纸盒' : '从下方看纸盒'"
            >
                <g v-for="face in model.faces" :key="face.pos">
                    <polygon
                        :points="face.points"
                        stroke="#35416a"
                        stroke-width=".031"
                        stroke-linejoin="round"
                        :fill="frame?.error && face.duplicate ? '#ff8251' : paints[face.index]"
                    />
                    <text
                        :x="face.x"
                        :y="face.y + 0.08"
                        text-anchor="middle"
                        font-size=".24"
                        fill="#20345c"
                    >
                        {{ face.pos + 1 }}
                    </text>
                </g>
            </svg>
            <div class="actions">
                <button :disabled="!faces.length" @click="side = (side + 1) % 8">转面 ↻</button>
                <button :aria-pressed="album" @click="album = !album">{{
                    album ? '回纸样' : '图鉴 ' + shelf.done.length + '/11'
                }}</button>
            </div>
            <small v-if="temporary" role="status">图鉴仅本次可用</small>
        </div>
    </div>
</template>
<script setup>
    import { ref, watch, computed } from 'vue';

    import { boxNets } from '@/config/maker/siteTasks';
    import { readShelf, saveShelf } from '@/services/learning/makerLog';
    import { netKey, projectPaper } from '@/utils/learning/maker/paperFold';
    import { boxFaces } from '@/utils/learning/maker/structures';

    const props = defineProps({
        kind: String,
        data: Object,
        state: Object,
        frame: Object,
        cursor: Number
    });
    const paints = ['#ffc568', '#fadc92', '#79d4c0', '#b6bef9', '#79c6f2', '#ffa2a0'];
    const side = ref(0);
    const album = ref(false);
    const temporary = ref(false);
    const shelf = ref(readShelf('boxNets', boxNets));
    const emit = defineEmits(['act']);
    const faces = computed(() => boxFaces(props.state.values));
    const model = computed(() => projectPaper(faces.value, props.frame?.angle || 0, side.value));
    const pattern = computed(() => {
        if (!props.state.show || !props.state.last?.hit) return '';
        return netKey(faces.value);
    });

    watch(
        () => props.state,
        () => {
            album.value = false;
        }
    );
    watch(
        pattern,
        (id) => {
            if (!id || shelf.value.done.includes(id)) return;
            shelf.value.done.push(id);
            temporary.value = !saveShelf('boxNets', shelf.value);
        },
        { immediate: true }
    );
</script>
<style scoped lang="scss">
    .bench-box {
        width: 96%;
        height: 96%;
        display: flex;
        align-items: center;
        gap: 4cqw;
        .paper,
        .album {
            display: grid;
            gap: 2px;
            width: min(54cqw, 94cqh);
            aspect-ratio: 1;
            flex-shrink: 0;
        }
        .album {
            grid-template: repeat(4, minmax(0, 1fr)) / repeat(3, minmax(0, 1fr));
            span,
            strong {
                display: grid;
                place-items: center;
                grid-template: minmax(0, 1fr) / minmax(0, 1fr);
                background: #ffffffc9;
                color: #127267;
                border-radius: 6px;
                font-size: clamp(11px, min(4cqw, 12cqh), 20px);
            }
            .current,
            strong {
                background: #ffdf89;
                color: #784113;
            }
        }
        .paper {
            grid-template: repeat(5, minmax(0, 1fr)) / repeat(5, minmax(0, 1fr));
            .spot {
                display: grid;
                place-items: center;
                border: 0;
                border-radius: 12%;
                min-height: 0;
                padding: 0;
                background: #ffffffe0;
                color: #5d7092;
                font-size: clamp(11px, min(3.6cqw, 10cqh), 19px);
                box-shadow: none;
                opacity: 1;
                &[aria-pressed='true'] {
                    background: #167f72;
                    color: white;
                }
                &:disabled[aria-pressed='true'] {
                    background: #354979;
                }
                &.bad {
                    background: #b84125;
                }
            }
        }
        .model {
            display: grid;
            flex: 1;
            height: min(95%, 48cqw);
            grid-template: minmax(0, 1fr) auto/minmax(0, 1fr);
            justify-items: center;
            gap: 6px;
            min-width: 0;
            small {
                align-self: center;
                color: #354979;
                font-size: clamp(11px, 3.5cqw, 18px);
            }
            .actions {
                display: flex;
                gap: 4px;
                align-items: center;
            }
            button {
                white-space: nowrap;
                padding: 3px clamp(3px, 1cqw, 8px);
                &[aria-pressed='true'] {
                    background: #354979;
                    color: white;
                }
                min-height: 28px;
                font-size: clamp(12px, 3cqw, 17px);
            }
        }
    }
</style>
