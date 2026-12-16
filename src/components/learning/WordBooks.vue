<template>
    <!-- 共享分册顺序，两门课各自保留进度 -->
    <div class="word-books" role="group" aria-label="词图分册">
        <button
            v-for="(label, i) in wordBooks"
            :key="label"
            :aria-pressed="i === page"
            @click="i !== page && emit('select', i * bookSize)"
            >{{ label }}</button
        >
    </div>
</template>
<script setup>
    import { computed } from 'vue';

    import { bookSize, wordBooks } from '@/config/pinyin';

    const props = defineProps({ index: { type: Number, required: true } });
    const emit = defineEmits(['select']);
    const page = computed(() => Math.floor(props.index / bookSize));
</script>
<style scoped lang="scss">
    .word-books {
        display: flex;
        gap: 4px;
        margin-block: var(--gap) 0;
        button {
            flex: 1;
            padding: 4px 0;
            font-size: clamp(13px, 1.15vw, 16px);
            min-height: clamp(30px, 5vh, 42px);
            border-radius: 22px;
        }
    }
</style>
