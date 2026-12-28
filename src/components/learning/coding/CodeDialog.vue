<template>
    <!-- 原生对话框限制键盘焦点，关闭后回到触发按钮 -->
    <dialog
        ref="popup"
        class="lesson-dialog"
        :aria-label="title"
        @cancel.prevent="emit('close')"
        @click.self="emit('close')"
    >
        <div class="inside">
            <header
                ><h2>{{ title }}</h2
                ><button aria-label="关闭" @click="emit('close')">×</button></header
            >
            <slot />
        </div>
    </dialog>
</template>
<script setup>
    import { ref, onMounted, onBeforeUnmount } from 'vue';

    defineProps({ title: { type: String, required: true } });
    const popup = ref(null);
    const emit = defineEmits(['close']);

    onMounted(() => popup.value.showModal());
    onBeforeUnmount(() => popup.value?.close());
</script>
<style scoped lang="scss">
    dialog {
        margin: auto;
        padding: 0;
        max-height: 94dvh;
        max-width: 96vw;
        width: 600px;
        background: #fffefa;
        color: var(--ink);
        border: 0;
        border-radius: var(--curve);
        box-shadow: 0 18px 66px #14352d38;
        &::backdrop {
            background: #14363775;
            backdrop-filter: blur(4px);
        }
        .inside {
            padding: clamp(12px, 2vw, 24px);
            display: grid;
            gap: var(--gap);
            grid-template-columns: minmax(0, 1fr);
            header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 6px;
                h2 {
                    font-size: clamp(19px, 2.5vw, 26px);
                }
                button {
                    display: grid;
                    place-items: center;
                    flex: none;
                    border: 1px solid #cddfe1;
                    border-radius: var(--control-radius);
                    width: var(--tap, 38px);
                    min-height: var(--tap, 38px);
                    padding: 4px;
                    background: white;
                    color: var(--ink);
                    font: 700 22px/1 system-ui;
                    cursor: pointer;
                    &:hover {
                        background: var(--tint, #e6f5ef);
                    }
                }
            }
        }
    }
</style>
