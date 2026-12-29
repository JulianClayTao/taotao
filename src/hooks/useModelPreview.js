import { ref, onMounted, shallowRef, onBeforeUnmount } from 'vue';

import { SceneManager } from '@/utils/threeScene';

// 单模型预览页共享挂载和失败状态，模型资源仍由各页按自己的复用范围管理。
export function useModelPreview(background) {
    const viewerRef = ref(null);
    const preview = shallowRef(null);
    const unavailable = ref(false);
    onMounted(() => {
        try {
            preview.value = SceneManager.create(viewerRef.value);
            preview.value.scene.background.set(background);
        } catch {
            unavailable.value = true;
        }
    });
    onBeforeUnmount(() => SceneManager.dispose(preview.value));
    return { viewerRef, preview, unavailable };
}
