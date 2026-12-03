<template>
    <section class="viewer-page">
        <!-- 本地文件与导出操作 -->
        <header class="toolbar">
            <div>
                <h2>3MF 模型查看器</h2>
                <p aria-live="polite">{{
                    state.details || '选择本地 3MF 或 STL 文件，或将文件拖入预览区'
                }}</p>
            </div>
            <div class="actions">
                <input
                    ref="picker"
                    type="file"
                    accept=".3mf,.stl"
                    hidden
                    @change="fileAction.select"
                />
                <el-button type="primary" @click="fileAction.pick">打开模型</el-button>
                <el-button
                    :disabled="!state.file || state.busy"
                    :loading="state.exporting"
                    @click="exportAction.save('model')"
                >
                    导出模型
                </el-button>
                <el-button
                    v-if="hasProject"
                    :disabled="state.busy"
                    @click="exportAction.save('project')"
                    >{{ state.knitted ? '保存原始工程' : '保存完整工程' }}</el-button
                >
                <el-button v-if="state.busy" @click="fileAction.cancel">取消处理</el-button>
            </div>
        </header>

        <!-- 可打印针纹的实际尺寸 -->
        <div v-if="state.file" class="knit-tools" role="group" aria-label="针织转换">
            <label
                >针距（mm）<el-input-number
                    v-model="state.pitch"
                    aria-label="针距"
                    :min="0.1"
                    :step="0.5"
                    size="small"
                    controls-position="right"
            /></label>
            <label
                >凸起（mm）<el-input-number
                    v-model="state.relief"
                    aria-label="凸起"
                    :min="0.01"
                    :step="0.1"
                    size="small"
                    controls-position="right"
            /></label>
            <el-button
                size="small"
                :disabled="state.busy || state.exporting"
                @click="fileAction.open(state.file, { pitch: state.pitch, relief: state.relief })"
                >生成针织模型</el-button
            >
            <el-button
                v-if="state.knitted"
                size="small"
                :disabled="state.busy || state.exporting"
                @click="fileAction.open(state.file)"
                >还原模型</el-button
            >
        </div>

        <!-- 交互式模型预览 -->
        <div
            v-loading="state.busy"
            class="preview"
            :aria-busy="state.busy"
            :element-loading-text="state.message"
            element-loading-background="rgba(8, 15, 24, 0.84)"
            @dragover.prevent
            @drop.prevent="fileAction.drop"
        >
            <div ref="viewport" class="canvas"></div>
            <div v-if="state.failed" class="notice error" role="alert">{{ state.message }}</div>
            <el-button v-if="state.file" class="reset" @click="viewAction.fit">重置视角</el-button>
        </div>
    </section>
</template>

<script setup>
    import { ref, computed, reactive, onMounted, onBeforeUnmount } from 'vue';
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

    import { SceneManager } from '@/utils/threeScene';
    import { ThreeMfLoader } from '@/utils/threeMf/ThreeMfLoader';

    const state = reactive({
        file: null,
        busy: false,
        failed: false,
        exporting: false,
        message: '',
        details: '',
        pitch: 4,
        relief: 0.9,
        knitted: false
    });

    const picker = ref(null);
    const viewport = ref(null);
    let ctx;
    let observer;
    let session;
    let loading;
    let plate;
    let grid;

    const hasProject = computed(() => /\.3mf$/i.test(state.file?.name ?? ''));

    onMounted(() => {
        try {
            ctx = SceneManager.create(viewport.value);
            ctx.scene.background.set(0x151b22);
            ctx.scene.add(new HemisphereLight(0xffffff, 0xd9d9dd, 1.35));
            plate = new Mesh(
                new BoxGeometry(1, 1, 1),
                new MeshStandardMaterial({
                    color: 0xc0cad3,
                    roughness: 1,
                    polygonOffset: true,
                    polygonOffsetFactor: 1,
                    polygonOffsetUnits: 1
                })
            );
            grid = new GridHelper(1, 16, 0x8c9ba8, 0xa8b5c0);
            grid.position.y = 0.5;
            plate.add(grid);
            plate.scale.set(3, 0.045, 3);
            plate.position.y = -0.0225;
            ctx.scene.add(plate);
            observer = new ResizeObserver(() => SceneManager.resize(ctx));
            observer.observe(viewport.value);
        } catch {
            state.failed = true;
            state.message = '无法初始化 WebGL，请检查浏览器的图形加速设置。';
        }
    });

    onBeforeUnmount(() => {
        fileAction.cancel();
        observer?.disconnect();
        session?.dispose();
        session = null;
        grid?.dispose();
        plate?.geometry.dispose();
        plate?.material.dispose();
        SceneManager.dispose(ctx);
    });

    const viewAction = {
        placePlate(bounds) {
            const size = bounds.getSize(new Vector3());
            const center = bounds.getCenter(new Vector3());
            const side = 1.35 * Math.max(size.x, size.z, size.y * 0.35, 0.001);
            const thickness = side * 0.015;
            plate.scale.set(side, thickness, side);
            plate.position.set(center.x, bounds.min.y - thickness / 2, center.z);
        },

        fit() {
            if (!session) return;
            const bounds = new Box3().setFromObject(session.model);
            viewAction.placePlate(bounds);
            const sphere = bounds.expandByObject(plate).getBoundingSphere(new Sphere());
            const radius = Math.max(sphere.radius, 0.001);
            const vertical = (ctx.camera.fov * Math.PI) / 360;
            const horizontal = Math.atan(Math.tan(vertical) * ctx.camera.aspect);
            const distance = (1.12 * radius) / Math.sin(Math.min(vertical, horizontal));
            ctx.camera.near = radius / 1000;
            ctx.camera.far = distance + radius * 100;
            ctx.camera.updateProjectionMatrix();
            ctx.camera.position
                .copy(sphere.center)
                .addScaledVector(new Vector3(1, 0.55, 1).normalize(), distance);
            ctx.controls.target.copy(sphere.center);
            ctx.controls.update();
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

        drop(event) {
            const file = event.dataTransfer.files[0];
            if (file) fileAction.open(file);
        },

        async open(file, knit = null) {
            if (!ctx) return;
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
                session = next;
                state.file = file;
                state.knitted = Boolean(knit);
                state.exporting = false;

                ctx.scene.add(session.model);
                viewAction.fit();

                const { instances, faces, colors } = session.stats;
                const finish = knit ? ` · 针距 ${knit.pitch} mm / 凸起 ${knit.relief} mm` : '';
                state.details = `${file.name}${finish} · ${instances} 个实例 · ${faces.toLocaleString()} 个三角面 · ${colors} 色`;

                // 场景的渲染循环已在运行，等新模型提交首帧后再撤下遮罩。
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
            if (model) suffix = state.knitted ? '-knit' : '-model';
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
    .viewer-page {
        display: flex;
        flex-direction: column;
        height: 100%;
        .toolbar {
            display: flex;
            justify-content: space-between;
            flex-wrap: wrap;
            align-items: center;
            gap: 16px;
            padding: 18px 24px;
            background: #fff;
            border-bottom: 1px solid #dde1e8;
            h2 {
                font-size: 20px;
                color: #1a1a2e;
            }
            p {
                margin-top: 5px;
                font-size: 13px;
                color: #586273;
                overflow-wrap: anywhere;
            }
            .actions {
                display: flex;
                flex-wrap: wrap;
                gap: 8px;
                .el-button {
                    margin: 0;
                }
            }
        }
        .knit-tools {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 10px 18px;
            padding: 10px 24px;
            background: #f8fafb;
            border-bottom: 1px solid #dde1e8;
            label {
                display: flex;
                align-items: center;
                gap: 4px;
                color: #384456;
                font-size: 13px;
            }
            .el-input-number {
                width: 84px;
            }
            .el-button {
                margin: 0;
            }
        }
        .preview {
            position: relative;
            flex: 1;
            min-height: 0;
            .canvas {
                position: absolute;
                inset: 0;
            }
            .notice {
                position: absolute;
                top: 16px;
                left: 16px;
                right: 16px;
                padding: 12px;
                background: white;
                border-radius: 6px;
                overflow-wrap: anywhere;
                &.error {
                    color: #a32929;
                }
            }
            .reset {
                position: absolute;
                right: 16px;
                bottom: 16px;
            }
        }
    }
</style>
