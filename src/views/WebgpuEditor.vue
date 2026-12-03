<template>
    <!-- WebGPU 编辑工作区 -->
    <ModelEditor backend="WebGPU" :render-action="renderAction" />
</template>

<script setup>
    import { WebGPURenderer, MeshStandardNodeMaterial } from 'three/webgpu';

    import ModelEditor from '@/components/editor/ModelEditor.vue';

    const renderAction = {
        async createRenderer() {
            if (!navigator.gpu)
                throw new Error('当前浏览器未提供 WebGPU，可返回工具库打开 WebGL 版。');
            const renderer = new WebGPURenderer({ antialias: true });
            await renderer.init();
            // Three.js 可能退回 WebGL 2，此入口只接受原生 WebGPU 后端。
            if (!renderer.backend.isWebGPUBackend) {
                renderer.dispose();
                throw new Error('当前设备无法启动 WebGPU，可返回工具库打开 WebGL 版。');
            }
            return renderer;
        },

        createMaterial(options) {
            return new MeshStandardNodeMaterial(options);
        }
    };
</script>
