<template>
    <!-- WebGL 编辑工作区 -->
    <ModelEditor backend="WebGL" :render-action="renderAction" />
</template>

<script setup>
    import { WebGLRenderer, MeshStandardMaterial } from 'three';

    import ModelEditor from '@/components/editor/ModelEditor.vue';

    const renderAction = {
        createRenderer() {
            return new WebGLRenderer({ antialias: true });
        },

        createMaterial(options) {
            return new MeshStandardMaterial(options);
        }
    };
</script>
