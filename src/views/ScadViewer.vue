<template>
    <div class="scad-page">
        <!-- 左侧编辑面板 -->
        <div class="config-panel">
            <div class="panel-header">
                <h2 class="panel-title">OpenSCAD 查看器</h2>
                <p class="panel-desc">编写或上传 OpenSCAD 脚本，编译并渲染 3D 模型</p>
            </div>

            <!-- 上传 SCAD -->
            <div class="panel-block">
                <p class="block-label">上传 .scad 文件</p>
                <el-upload
                    class="file-upload"
                    drag
                    :auto-upload="false"
                    :show-file-list="false"
                    accept=".scad"
                    @change="handleScadUpload"
                >
                    <div class="upload-inner">
                        <el-icon class="upload-icon"><UploadFilled /></el-icon>
                        <div class="upload-text">
                            <span v-if="!scadFileName">拖拽或点击选择 .scad 文件</span>
                            <span v-else class="file-name">{{ scadFileName }}</span>
                        </div>
                    </div>
                </el-upload>
            </div>

            <!-- 代码编辑器 -->
            <div class="panel-block code-block">
                <p class="block-label">SCAD 代码</p>
                <div class="editor-wrap">
                    <el-input
                        v-model="scadCode"
                        type="textarea"
                        :rows="16"
                        placeholder="输入 OpenSCAD 代码..."
                        class="code-editor"
                        spellcheck="false"
                    />
                </div>
            </div>

            <!-- 示例按钮 -->
            <div class="panel-block">
                <div class="example-btns">
                    <span class="example-label">示例：</span>
                    <el-button size="small" @click="loadExample('cube')">立方体</el-button>
                    <el-button size="small" @click="loadExample('sphere')">球体</el-button>
                    <el-button size="small" @click="loadExample('cylinder')">圆柱</el-button>
                    <el-button size="small" @click="loadExample('combined')">组合体</el-button>
                </div>
            </div>

            <!-- 编译按钮 -->
            <div class="panel-block">
                <el-button
                    type="primary"
                    size="large"
                    class="compile-btn"
                    :loading="isCompiling"
                    :disabled="!scadCode.trim() || isCompiling"
                    @click="compileAndRender"
                >
                    {{ isCompiling ? '编译中...' : '编译并渲染' }}
                </el-button>
            </div>

            <!-- 状态信息 -->
            <div v-if="statusMsg" class="panel-block">
                <div class="status-msg" :class="{ error: isError }">{{ statusMsg }}</div>
            </div>
        </div>

        <!-- 右侧 3D 预览 -->
        <div class="preview-panel">
            <div class="preview-header">
                <h3>3D 预览</h3>
                <span v-if="meshInfo" class="mesh-info">{{ meshInfo }}</span>
            </div>
            <div ref="viewerRef" class="viewer-container"></div>
        </div>
    </div>
</template>

<script setup>
    import { ref, onMounted, onBeforeUnmount } from 'vue';
    import { UploadFilled } from '@element-plus/icons-vue';
    import { ElMessage } from 'element-plus';
    import * as THREE from 'three';
    import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
    import { SceneManager } from '@/utils/threeScene';
    import { createOpenSCAD } from 'openscad-wasm';

    // ── 状态 ───────────────────────────────────────────────────────────────
    const viewerRef = ref(null);
    const scadCode = ref('');
    const scadFileName = ref('');
    const isCompiling = ref(false);
    const statusMsg = ref('');
    const isError = ref(false);
    const meshInfo = ref('');

    let sceneCtx = null;
    let currentMesh = null;

    // ── 示例代码 ───────────────────────────────────────────────────────────
    const examples = {
        cube: `// 立方体
cube([20, 20, 20], center = true);`,
        sphere: `// 球体
sphere(r = 15, $fn = 64);`,
        cylinder: `// 圆柱
cylinder(h = 30, r = 10, center = true, $fn = 64);`,
        combined: `// 组合体：立方体减去球体
difference() {
    cube([30, 30, 30], center = true);
    sphere(r = 18, $fn = 64);
}

// 顶部加一个小圆柱
translate([0, 0, 20])
    cylinder(h = 10, r = 5, center = true, $fn = 32);`
    };

    // ── 生命周期 ───────────────────────────────────────────────────────────
    onMounted(() => {
        sceneCtx = SceneManager.create(viewerRef.value);
        sceneCtx.scene.background = new THREE.Color(0x1a1b26);
        window.addEventListener('resize', handleResize);
    });

    onBeforeUnmount(() => {
        window.removeEventListener('resize', handleResize);
        SceneManager.dispose(sceneCtx);
    });

    function handleResize() {
        SceneManager.resize(sceneCtx);
    }

    // ── 文件上传 ───────────────────────────────────────────────────────────
    function handleScadUpload(uploadFile) {
        const file = uploadFile.raw;
        if (!file) return;
        scadFileName.value = file.name;

        const reader = new FileReader();
        reader.onload = (e) => {
            scadCode.value = e.target.result;
            statusMsg.value = '';
            isError.value = false;
        };
        reader.readAsText(file);
    }

    // ── 加载示例 ───────────────────────────────────────────────────────────
    function loadExample(name) {
        scadCode.value = examples[name] || '';
        scadFileName.value = '';
        statusMsg.value = '';
        isError.value = false;
    }

    // ── 编译并渲染 ─────────────────────────────────────────────────────────
    async function compileAndRender() {
        if (!scadCode.value.trim()) return;
        isCompiling.value = true;
        statusMsg.value = '正在编译 SCAD...';
        isError.value = false;

        try {
            // 使用 openscad-wasm 编译 SCAD → STL
            const stlString = await compileScadToStl(scadCode.value);

            // 解析 STL 并渲染
            renderStl(stlString);

            statusMsg.value = '编译渲染成功！';
        } catch (err) {
            console.error(err);
            statusMsg.value = '编译失败: ' + (err.message || err);
            isError.value = true;
            ElMessage.error('SCAD 编译失败');
        } finally {
            isCompiling.value = false;
        }
    }

    /**
     * 使用 openscad-wasm 将 SCAD 代码编译为 STL 字符串
     */
    async function compileScadToStl(scadSource) {
        const openscad = await createOpenSCAD();
        const result = openscad.renderToStl(scadSource);
        // renderToStl 返回 Uint8Array（二进制 STL）
        return result;
    }

    /**
     * 解析 STL 字符串并渲染到 Three.js 场景
     */
    function renderStl(stlData) {
        const loader = new STLLoader();
        let geometry;

        // 判断数据类型并解析
        if (stlData instanceof Uint8Array) {
            // Uint8Array → ArrayBuffer
            geometry = loader.parse(stlData.buffer);
        } else if (stlData instanceof ArrayBuffer) {
            geometry = loader.parse(stlData);
        } else if (typeof stlData === 'string') {
            const encoder = new TextEncoder();
            const stlBuffer = encoder.encode(stlData);
            geometry = loader.parse(stlBuffer.buffer);
        } else {
            throw new Error('不支持的 STL 数据格式');
        }

        // 创建材质和网格
        const material = new THREE.MeshStandardMaterial({
            color: 0x667eea,
            roughness: 0.4,
            metalness: 0.1,
            side: THREE.DoubleSide
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.name = 'scad-mesh';

        // 清除旧模型
        if (currentMesh) {
            sceneCtx.scene.remove(currentMesh);
            currentMesh.geometry.dispose();
            currentMesh.material.dispose();
        }

        currentMesh = mesh;
        sceneCtx.scene.add(mesh);

        // 自动适配相机
        fitCamera(mesh);

        // 显示网格信息
        const triCount = geometry.index ? geometry.index.count / 3 : geometry.attributes.position.count / 3;
        meshInfo.value = `三角面: ${Math.round(triCount).toLocaleString()}`;
    }

    function fitCamera(obj) {
        const box = new THREE.Box3().setFromObject(obj);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        const distance = maxDim * 2.2;

        sceneCtx.camera.position.set(
            center.x + distance,
            center.y + distance * 0.6,
            center.z + distance
        );
        sceneCtx.controls.target.copy(center);
        sceneCtx.controls.update();
    }
</script>

<style lang="scss" scoped>
    .scad-page {
        display: flex;
        height: 100%;
        overflow: hidden;
    }

    /* ── 左侧面板 ─────────────────────────────────────────── */
    .config-panel {
        width: 420px;
        flex-shrink: 0;
        border-right: 1px solid #e8ecf0;
        overflow-y: auto;
        padding: 32px 24px;
        background: #fafbfc;
    }

    .panel-header {
        margin-bottom: 28px;

        .panel-title {
            font-size: 20px;
            color: #1a1a2e;
            font-weight: 700;
        }

        .panel-desc {
            margin-top: 6px;
            font-size: 13px;
            color: #8c8c8c;
        }
    }

    .panel-block {
        margin-bottom: 20px;

        .block-label {
            font-size: 13px;
            font-weight: 600;
            color: #1a1a2e;
            margin-bottom: 10px;
        }
    }

    .file-upload {
        :deep(.el-upload) {
            width: 100%;
        }

        :deep(.el-upload-dragger) {
            padding: 20px;
            border-radius: 10px;
            border-color: #d0d5dd;
            background: #fff;
            transition: border-color 0.2s;

            &:hover {
                border-color: #667eea;
            }
        }
    }

    .upload-inner {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;

        .upload-icon {
            font-size: 28px;
            color: #667eea;
        }

        .upload-text {
            font-size: 13px;
            color: #606266;

            .file-name {
                color: #667eea;
                font-weight: 500;
                word-break: break-all;
            }
        }
    }

    .code-block {
        .editor-wrap {
            border-radius: 8px;
            overflow: hidden;
            border: 1px solid #e8ecf0;
        }

        :deep(.el-textarea__inner) {
            font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
            font-size: 13px;
            line-height: 1.6;
            border: none;
            border-radius: 0;
            background: #1e1e2e;
            color: #cdd6f4;
            resize: none;

            &:focus {
                box-shadow: none;
            }

            &::placeholder {
                color: #585b70;
            }
        }
    }

    .example-btns {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;

        .example-label {
            font-size: 12px;
            color: #8c8c8c;
        }
    }

    .compile-btn {
        width: 100%;
        height: 44px;
        border-radius: 10px;
        font-size: 15px;
        font-weight: 600;
    }

    .status-msg {
        padding: 12px 16px;
        border-radius: 8px;
        font-size: 13px;
        background: #f0f9eb;
        color: #67c23a;
        border: 1px solid #e1f3d8;

        &.error {
            background: #fef0f0;
            color: #f56c6c;
            border-color: #fde2e2;
        }
    }

    /* ── 右侧预览 ─────────────────────────────────────────── */
    .preview-panel {
        flex: 1;
        display: flex;
        flex-direction: column;
        overflow: hidden;
    }

    .preview-header {
        padding: 16px 24px;
        border-bottom: 1px solid #e8ecf0;
        display: flex;
        align-items: center;
        justify-content: space-between;
        background: #fafbfc;

        h3 {
            font-size: 15px;
            color: #1a1a2e;
            font-weight: 600;
        }

        .mesh-info {
            font-size: 12px;
            color: #667eea;
        }
    }

    .viewer-container {
        flex: 1;
        position: relative;
        overflow: hidden;
    }
</style>
