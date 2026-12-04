<template>
    <!-- 卡带载入面板，百分比对应当前处理阶段 -->
    <div class="load-screen">
        <section class="cartridge" aria-label="模型载入进度">
            <header>
                <h4>载入模型</h4>
                <span v-if="total > 1">文件 {{ index }} / {{ total }}</span>
            </header>

            <!-- 文件、阶段进度与取消操作 -->
            <div class="display">
                <strong :title="name">{{ name }}</strong>
                <div class="readout">
                    <span role="status">{{ progress.stage }}</span>
                    <b v-if="progress.percent !== null">{{ progress.percent }}%</b>
                </div>
                <div
                    class="meter"
                    :class="{ pending: progress.percent === null }"
                    role="progressbar"
                    :aria-label="progress.stage"
                    aria-valuemin="0"
                    aria-valuemax="100"
                    :aria-valuenow="progress.percent"
                >
                    <i
                        :style="{
                            width: progress.percent === null ? '25%' : progress.percent + '%'
                        }"
                    ></i>
                </div>
            </div>
            <footer>
                <button type="button" @click="emit('cancel')">取消导入</button>
            </footer>
        </section>
    </div>
</template>

<script setup>
    defineProps({
        name: { type: String, required: true },
        index: { type: Number, required: true },
        total: { type: Number, required: true },
        progress: { type: Object, required: true }
    });

    const emit = defineEmits(['cancel']);
</script>

<style scoped lang="scss">
    .load-screen {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
        padding: 12px;
        background: rgb(4 12 20 / 60%);
        .cartridge {
            width: min(100%, 360px);
            box-sizing: border-box;
            overflow: hidden;
            border: 1px solid var(--ui-line);
            border-top: 3px solid var(--ui-accent);
            border-radius: 4px 14px 4px 4px;
            background: var(--ui-panel);
            box-shadow:
                0 5px 0 var(--ui-base),
                0 12px 32px rgb(0 0 0 / 35%);
            header,
            footer {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 10px 16px;
            }
            header {
                background: var(--ui-raised);
                h4 {
                    margin: 0;
                    color: var(--ui-text);
                    font-size: 16px;
                }
                span {
                    color: var(--ui-muted);
                    font: 12px var(--arcade-mono);
                }
            }
            .display {
                margin: 14px 14px 0;
                border: 1px solid var(--ui-line);
                border-radius: 3px;
                padding: 12px;
                background: var(--ui-base);
                strong {
                    display: block;
                    overflow: hidden;
                    white-space: nowrap;
                    text-overflow: ellipsis;
                    color: var(--ui-text);
                    font: bold 15px var(--arcade-mono);
                }
                .readout {
                    display: flex;
                    align-items: baseline;
                    justify-content: space-between;
                    gap: 8px;
                    margin: 12px 0 6px;
                    font-size: 12px;
                    color: var(--ui-muted);
                    overflow-wrap: anywhere;
                    b {
                        color: var(--ui-accent);
                        font: bold 16px var(--arcade-mono);
                    }
                }
                .meter {
                    overflow: hidden;
                    height: 10px;
                    background: var(--ui-raised);
                    mask-image: repeating-linear-gradient(90deg, black 0 7px, transparent 7px 9px);
                    i {
                        display: block;
                        height: 100%;
                        background: var(--ui-accent);
                    }
                    &.pending i {
                        background: var(--ui-contact);
                        animation: scan 1.3s ease-in-out infinite alternate;
                        @media (prefers-reduced-motion: reduce) {
                            animation: none;
                        }
                    }
                }
            }
            footer {
                &::before {
                    content: '';
                    width: 45px;
                    height: 6px;
                    background: repeating-linear-gradient(
                        90deg,
                        var(--ui-contact) 0 4px,
                        transparent 4px 7px
                    );
                }
                button {
                    padding: 4px 10px;
                    border: 1px solid var(--ui-line);
                    border-radius: 3px;
                    background: var(--ui-raised);
                    color: var(--ui-text);
                    cursor: pointer;
                    &:hover,
                    &:focus-visible {
                        border-color: var(--ui-accent);
                    }
                }
            }
        }
    }
    @keyframes scan {
        to {
            transform: translateX(300%);
        }
    }
</style>
