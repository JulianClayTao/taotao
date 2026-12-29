<template>
    <section
        class="model-studio"
        aria-label="3MF 模型查看器"
        @dragenter.prevent="fileAction.dragEnter"
        @dragleave.prevent="fileAction.dragLeave"
        @dragover.prevent
        @drop.prevent="fileAction.drop"
    >
        <!-- 三维视口、相机控制与任务反馈 -->
        <div class="studio-layout">
            <section class="view-panel" aria-label="三维预览">
                <header class="view-bar">
                    <div class="workspace-heading"
                        ><ReturnLink inline /><h2
                            ><el-icon><Monitor /></el-icon>3MF 模型查看器</h2
                        ></div
                    >
                    <div class="view-controls">
                        <button
                            type="button"
                            :aria-pressed="state.showGrid"
                            :disabled="state.unavailable"
                            @click="viewAction.toggleGrid"
                            ><el-icon><Grid /></el-icon>网格</button
                        >
                        <button
                            type="button"
                            :disabled="state.unavailable"
                            @click="viewAction.fit()"
                            ><el-icon><Aim /></el-icon>重置视角</button
                        >
                    </div>
                </header>
                <div class="stage" :aria-busy="state.busy">
                    <div ref="viewport" class="canvas"></div>
                    <div
                        v-if="!state.unavailable"
                        class="directions"
                        role="group"
                        aria-label="标准视角"
                    >
                        <button
                            v-for="(direction, label) in DIRECTIONS"
                            :key="label"
                            @click="viewAction.fit(direction)"
                            >{{ label }}</button
                        >
                    </div>
                    <div class="specimen" v-if="!state.file && !state.busy && !state.unavailable">
                        <span class="sample-mark"></span>示例模型 <b>环面结</b>
                    </div>
                    <div v-if="state.busy" class="stage-mask" role="status">
                        <el-icon class="is-loading"><Loading /></el-icon>
                        <strong>{{ state.message }}</strong>
                        <el-button @click="fileAction.cancel">取消处理</el-button>
                    </div>
                    <div v-if="state.failed" class="notice error" role="alert">{{
                        state.message
                    }}</div>
                    <div v-if="state.dragDepth && !state.unavailable" class="drop-mask"
                        >松开以打开模型</div
                    >
                </div>
                <footer class="view-footer"
                    ><span>拖动旋转 · 滚轮或双指缩放</span
                    ><span v-if="state.file"
                        >包围盒 · <b>{{ state.dimensions }} mm</b></span
                    ></footer
                >
            </section>

            <!-- 文件、参数与导出操作 -->
            <input ref="picker" type="file" accept=".3mf,.stl" hidden @change="fileAction.select" />
            <ModelInspector
                :file="state.file"
                :stats="state.stats"
                :applied="state.applied"
                :busy="state.busy"
                :exporting="state.exporting"
                :unavailable="state.unavailable"
                @pick="fileAction.pick"
                @save="exportAction.save"
                @knit="fileAction.open(state.file, $event)"
                @restore="fileAction.open(state.file)"
            />
        </div>
    </section>
</template>

<script setup>
    import { ref, reactive, onMounted, onBeforeUnmount } from 'vue';
    import {
        Box3,
        Mesh,
        Sphere,
        Vector3,
        GridHelper,
        BoxGeometry,
        HemisphereLight,
        MeshStandardMaterial
    } from 'three';
    import { Aim, Grid, Loading, Monitor } from '@element-plus/icons-vue';

    import ReturnLink from '@/components/ReturnLink.vue';
    import ModelInspector from '@/components/threeMf/ModelInspector.vue';

    import { SceneManager } from '@/utils/threeScene';
    import { ThreeMfLoader } from '@/utils/threeMf/ThreeMfLoader';
    import { createSampleKnot } from '@/utils/threeMf/preview/sampleKnot';

    const DIRECTIONS = { 正视: [0, 0, 1], 俯视: [0, 1, 0], 侧视: [1, 0, 0] };
    const state = reactive({
        dimensions: '',
        file: null,
        busy: false,
        failed: false,
        exporting: false,
        message: '',
        stats: null,
        applied: null,
        showGrid: true,
        unavailable: false,
        dragDepth: 0
    });

    const picker = ref(null);
    const viewport = ref(null);
    let ctx;

    let session;
    let loading;
    let plate;
    let grid;
    let sample;

    onMounted(() => {
        try {
            ctx = SceneManager.create(viewport.value);
            ctx.scene.background.set(0xedeff3);
            ctx.scene.add(new HemisphereLight(0xffffff, 0xd9d9dd, 1.35));
            plate = new Mesh(
                new BoxGeometry(1, 1, 1),
                new MeshStandardMaterial({
                    color: 0xc5c9d5,
                    roughness: 1,
                    polygonOffset: true,
                    polygonOffsetFactor: 1,
                    polygonOffsetUnits: 1
                })
            );
            grid = new GridHelper(1, 24, 0xbd7664, 0x9199ab);
            grid.position.y = 0.5;
            plate.add(grid);
            ctx.scene.add(plate);
            sample = createSampleKnot();
            ctx.scene.add(sample);
            viewAction.fit();
            ctx.onResize = () => {
                if (sample) viewAction.fit();
            };
        } catch {
            state.unavailable = true;
            state.failed = true;
            state.message = '无法初始化 WebGL，请检查浏览器的图形加速设置。';
        }
    });

    onBeforeUnmount(() => {
        fileAction.cancel();

        session?.dispose();
        session = null;
        viewAction.clearSample();
        grid?.dispose();
        plate?.geometry.dispose();
        plate?.material.dispose();
        SceneManager.dispose(ctx);
    });

    const viewAction = {
        clearSample() {
            if (!sample) return;
            sample.removeFromParent();
            sample.traverse((part) => {
                part.geometry.dispose();
                part.material.dispose();
            });
            sample = null;
        },

        toggleGrid() {
            state.showGrid = !state.showGrid;
            grid.visible = state.showGrid;
            ctx.invalidate();
        },

        placePlate(bounds) {
            const size = bounds.getSize(new Vector3());
            state.dimensions = size
                .toArray()
                .map((value) => value.toFixed(2))
                .join(' × ');
            const center = bounds.getCenter(new Vector3());
            const side = 1.35 * Math.max(size.x, size.z, size.y * 0.35, 0.001);
            const thickness = side * 0.009;
            plate.scale.set(side, thickness, side);
            plate.position.set(center.x, bounds.min.y - thickness / 2, center.z);
        },

        fit(direction = [0.8, 0.48, 1]) {
            const model = session?.model ?? sample;
            if (!model) return;
            const bounds = new Box3().setFromObject(model, model === sample);
            viewAction.placePlate(bounds);
            const sphere = bounds.getBoundingSphere(new Sphere());
            const radius = Math.max(sphere.radius, 0.001);
            const vertical = (ctx.camera.fov * Math.PI) / 360;
            const horizontal = Math.atan(Math.tan(vertical) * ctx.camera.aspect);
            const distance = (1.28 * radius) / Math.sin(Math.min(vertical, horizontal));
            ctx.camera.near = radius / 1000;
            ctx.camera.far = distance + radius * 100;
            ctx.camera.updateProjectionMatrix();
            ctx.camera.position
                .copy(sphere.center)
                .addScaledVector(new Vector3(...direction).normalize(), distance);
            ctx.controls.target.copy(sphere.center);
            ctx.controls.update();
            ctx.invalidate();
        }
    };

    const fileAction = {
        pick() {
            picker.value.click();
        },

        cancel() {
            loading?.abort();
        },

        select(event) {
            const file = event.target.files[0];
            event.target.value = '';
            if (file) fileAction.open(file);
        },

        dragEnter(event) {
            if (event.dataTransfer.types.includes('Files')) state.dragDepth++;
        },

        dragLeave() {
            state.dragDepth = Math.max(0, state.dragDepth - 1);
        },

        drop(event) {
            state.dragDepth = 0;
            const file = event.dataTransfer.files[0];
            if (file) fileAction.open(file);
        },

        async open(file, knit = null) {
            if (!ctx || state.unavailable) return;
            fileAction.cancel();
            const controller = new AbortController();
            loading = controller;
            state.busy = true;
            state.failed = false;
            state.message = (knit ? '正在生成可打印针纹：' : '正在读取 ') + file.name + '…';
            try {
                if (!/\.(3mf|stl)$/i.test(file.name)) throw new Error('请选择 .3mf 或 .stl 文件');
                const next = await ThreeMfLoader.load(file, { signal: controller.signal, knit });
                if (controller.signal.aborted) {
                    next.dispose();
                    return;
                }
                session?.dispose();
                viewAction.clearSample();
                session = next;
                state.file = file;
                state.applied = knit;
                state.stats = next.stats;
                state.exporting = false;

                ctx.scene.add(session.model);
                viewAction.fit();

                // fit 已排入下一帧，等新模型提交后再撤下遮罩。
                state.message = '正在渲染 ' + file.name + '…';
                await new Promise((resolve) => requestAnimationFrame(resolve));
                if (controller.signal.aborted) return;
                state.message = '';
            } catch (error) {
                if (controller.signal.aborted) return;
                state.failed = true;
                state.message = error.message;
            } finally {
                if (loading === controller) {
                    loading = null;
                    state.busy = false;
                }
            }
        }
    };

    const exportAction = {
        async save(mode) {
            const source = session;
            if (!source) return;
            const model = mode === 'model';
            let suffix = '-project';
            if (model) suffix = state.applied ? '-knit' : '-model';
            const name = state.file.name.replace(/\.(3mf|stl)$/i, '') + suffix + '.3mf';
            if (model) state.exporting = true;
            try {
                const blob = model ? await source.exportModel() : source.exportProject();
                if (session !== source) return;
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = name;
                link.click();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            } catch (error) {
                if (session !== source) return;
                state.failed = true;
                state.message = error.message;
            } finally {
                if (model && session === source) state.exporting = false;
            }
        }
    };
</script>

<style scoped lang="scss">
    .model-studio {
        height: 100%;
        padding: 14px;
        .studio-layout {
            height: 100%;
            display: grid;
            grid-template-rows: minmax(0, 1fr);
            grid-template-columns: clamp(260px, 21vw, 340px) minmax(0, 1fr);
            grid-template-areas: 'inspector preview';
            gap: 14px;
            > .inspector {
                grid-area: inspector;
            }
        }
        .view-panel {
            grid-area: preview;
            min-height: 0;
            min-width: 0;
            display: flex;
            flex-direction: column;
            border: 1px solid var(--ui-line);
            border-radius: 12px;
            overflow: hidden;
            background: var(--ui-panel);
            .view-bar,
            .view-footer {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
            }
            .view-bar {
                padding: 12px 16px;
                border-bottom: 1px solid var(--ui-line);
                h2 {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    font-size: 16px;
                    .el-icon {
                        color: var(--ui-accent);
                    }
                }
                .view-controls {
                    display: flex;
                    gap: 4px;
                    button {
                        display: flex;
                        align-items: center;
                        gap: 5px;
                        min-height: 30px;
                        padding: 0 8px;
                        border: 1px solid transparent;
                        border-radius: 5px;
                        color: var(--ui-muted);
                        background: transparent;
                        font: inherit;
                        font-size: 14px;
                        cursor: pointer;
                        &[aria-pressed='true'] {
                            color: var(--ui-accent);
                            background: var(--ui-selected);
                        }
                        &:hover:enabled {
                            border-color: var(--ui-line);
                            color: var(--ui-text);
                        }
                    }
                }
            }
            .stage {
                flex: 1;
                min-height: 0;
                position: relative;
                overflow: hidden;
                background: var(--ui-panel);
                .canvas {
                    position: absolute;
                    inset: 0;
                }
                .directions {
                    position: absolute;
                    right: 16px;
                    top: 16px;
                    display: flex;
                    gap: 3px;
                    background: #ffffffed;
                    padding: 4px;
                    border-radius: 9px;
                    box-shadow: 0 2px 6px #26384714;
                    button {
                        background: none;
                        border: none;
                        color: var(--ui-text);
                        padding: 7px 11px;
                        border-radius: 6px;
                        &:hover {
                            color: var(--ui-accent);
                            background: var(--ui-selected);
                        }
                    }
                }
                .specimen {
                    position: absolute;
                    top: 16px;
                    left: 17px;
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    pointer-events: none;
                    color: var(--ui-muted);
                    font-size: 12px;
                    b {
                        color: var(--ui-text);
                        font-weight: 500;
                    }
                    .sample-mark {
                        width: 10px;
                        height: 10px;
                        border: 1px solid var(--ui-accent);
                        transform: rotate(45deg);
                    }
                }
                .stage-mask,
                .drop-mask {
                    position: absolute;
                    inset: 0;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    gap: 15px;
                    padding: 20px;
                    text-align: center;
                    overflow-wrap: anywhere;
                    background: #f8f9fcef;
                    .el-icon {
                        font-size: 32px;
                        color: var(--ui-accent);
                    }
                }
                .drop-mask {
                    pointer-events: none;
                    border: 2px dashed var(--ui-accent);
                    color: var(--ui-accent);
                }
                .notice {
                    position: absolute;
                    bottom: 12px;
                    left: 12px;
                    right: 12px;
                    border-radius: 6px;
                    padding: 12px;
                    font-size: 14px;
                    overflow-wrap: anywhere;
                }
            }
            .view-footer {
                padding: 10px 15px;
                border-top: 1px solid var(--ui-line);
                color: var(--ui-muted);
                font-size: 12px;
                b {
                    color: var(--ui-text);
                    font-family: var(--arcade-mono);
                }
            }
        }
    }
</style>
