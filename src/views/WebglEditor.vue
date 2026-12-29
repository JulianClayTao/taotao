<template>
    <!-- WebGL 编辑工作区 -->
    <ModelEditor backend="WebGL" :render-action="renderAction" />
</template>

<script setup>
    import { WebGLRenderer, MeshStandardMaterial } from 'three';

    import ModelEditor from '@/components/editor/ModelEditor.vue';

    const renderAction = {
        createRenderer() {
            try {
                return new WebGLRenderer({ antialias: true });
            } catch (error) {
                throw new Error('无法启动 WebGL，请检查浏览器的硬件加速设置。', { cause: error });
            }
        },

        createMaterial(options) {
            return new MeshStandardMaterial(options);
        }
    };
</script>
