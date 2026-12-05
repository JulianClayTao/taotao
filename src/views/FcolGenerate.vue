<template>
    <section class="fcol-page tool-layout" aria-label="生成 FCOL 文件">
        <!-- 左侧配置面板 -->
        <div class="config-panel">
            <!-- 上传区域 -->
            <div class="panel-block">
                <div class="workspace-heading"
                    ><p class="block-label">模型文件</p><ReturnLink inline
                /></div>
                <el-upload
                    class="fcol-upload"
                    drag
                    :auto-upload="false"
                    :show-file-list="false"
                    accept=".glb"
                    @change="fileAction.handleFileSelect"
                >
                    <div class="upload-inner">
                        <el-icon class="upload-icon"><UploadFilled /></el-icon>
                        <div class="upload-text">
                            <span v-if="!state.selectedFile">拖拽文件到此处，或点击选择</span>
                            <span v-else class="file-name">{{ state.selectedFile.name }}</span>
                        </div>
                        <div class="upload-hint">仅支持 .glb 格式</div>
                    </div>
                </el-upload>
            </div>

            <!-- 可选修复 -->
            <div class="panel-block">
                <p class="block-label">预处理选项</p>
                <div class="option-row">
                    <el-checkbox v-model="state.enableRepair">启用网格修复（Repair）</el-checkbox>
                    <span class="option-hint">修复模型网格问题，可能提升量化质量</span>
                </div>
            </div>

            <!-- 服务器地址 -->
            <div class="panel-block">
                <p class="block-label">服务器地址</p>
                <el-input
                    v-model="state.apiBase"
                    placeholder="留空使用代理，或填写完整地址如 http://..."
                    clearable
                />
            </div>

            <!-- 操作按钮 -->
            <div class="panel-block">
                <el-button
                    type="primary"
                    size="large"
                    class="start-btn"
                    :loading="state.isProcessing"
                    :disabled="!state.selectedFile || state.isProcessing"
                    @click="taskAction.startProcess"
                >
                    {{ state.isProcessing ? '处理中...' : '开始生成 FCOL' }}
                </el-button>
            </div>
        </div>

        <!-- 右侧进度面板 -->
        <div class="progress-panel">
            <div class="panel-header">
                <h2 class="panel-title">处理进度</h2>
            </div>

            <div class="steps-container">
                <!-- Step 1: 上传 -->
                <div class="step-item" :class="progressAction.getStepClass('upload')">
                    <div class="step-dot">
                        <el-icon v-if="state.steps.upload === 'done'" class="done-icon"
                            ><Check
                        /></el-icon>
                        <el-icon v-else-if="state.steps.upload === 'running'" class="loading-icon"
                            ><Loading
                        /></el-icon>
                        <span v-else class="step-num">1</span>
                    </div>
                    <div class="step-content">
                        <div class="step-header">
                            <h3>上传文件</h3>
                            <span class="step-status" :class="state.steps.upload">{{
                                progressAction.getStatusText(state.steps.upload)
                            }}</span>
                        </div>
                        <p v-if="state.steps.upload === 'error'" class="step-error">{{
                            state.errors.upload
                        }}</p>
                        <p v-else-if="state.uploadTaskId" class="step-detail"
                            >Task ID: {{ state.uploadTaskId }}</p
                        >
                    </div>
                </div>

                <!-- Step 2: 修复（可选） -->
                <div
                    v-if="state.enableRepair"
                    class="step-item"
                    :class="progressAction.getStepClass('repair')"
                >
                    <div class="step-dot">
                        <el-icon v-if="state.steps.repair === 'done'" class="done-icon"
                            ><Check
                        /></el-icon>
                        <el-icon v-else-if="state.steps.repair === 'running'" class="loading-icon"
                            ><Loading
                        /></el-icon>
                        <span v-else class="step-num">2</span>
                    </div>
                    <div class="step-content">
                        <div class="step-header">
                            <h3>网格修复</h3>
                            <span class="step-status" :class="state.steps.repair">{{
                                progressAction.getStatusText(state.steps.repair)
                            }}</span>
                        </div>
                        <p v-if="state.steps.repair === 'error'" class="step-error">{{
                            state.errors.repair
                        }}</p>
                        <p v-else-if="state.repairTaskId" class="step-detail"
                            >Task ID: {{ state.repairTaskId }}</p
                        >
                    </div>
                </div>

                <!-- Step 3: 量化 -->
                <div class="step-item" :class="progressAction.getStepClass('quantize')">
                    <div class="step-dot">
                        <el-icon v-if="state.steps.quantize === 'done'" class="done-icon"
                            ><Check
                        /></el-icon>
                        <el-icon v-else-if="state.steps.quantize === 'running'" class="loading-icon"
                            ><Loading
                        /></el-icon>
                        <span v-else class="step-num">{{ state.enableRepair ? 3 : 2 }}</span>
                    </div>
                    <div class="step-content">
                        <div class="step-header">
                            <h3>颜色量化（生成 FCOL）</h3>
                            <span class="step-status" :class="state.steps.quantize">{{
                                progressAction.getStatusText(state.steps.quantize)
                            }}</span>
                        </div>
                        <p v-if="state.steps.quantize === 'error'" class="step-error">{{
                            state.errors.quantize
                        }}</p>
                        <p v-else-if="state.quantizeTaskId" class="step-detail"
                            >Task ID: {{ state.quantizeTaskId }}</p
                        >
                    </div>
                </div>

                <!-- Step 4: 下载 -->
                <div class="step-item" :class="progressAction.getStepClass('download')">
                    <div class="step-dot">
                        <el-icon v-if="state.steps.download === 'done'" class="done-icon"
                            ><Check
                        /></el-icon>
                        <span v-else class="step-num">{{ state.enableRepair ? 4 : 3 }}</span>
                    </div>
                    <div class="step-content">
                        <div class="step-header">
                            <h3>下载 FCOL 文件</h3>
                            <span class="step-status" :class="state.steps.download">{{
                                progressAction.getStatusText(state.steps.download)
                            }}</span>
                        </div>
                        <a
                            v-if="state.downloadUrl"
                            :href="state.downloadUrl"
                            class="download-link"
                            target="_blank"
                            rel="noopener"
                        >
                            <el-icon><Download /></el-icon>
                            <span>点击下载 FCOL 文件</span>
                        </a>
                    </div>
                </div>
            </div>

            <!-- 日志区域 -->
            <div v-if="state.logs.length > 0" class="log-section">
                <p class="block-label">处理日志</p>
                <div class="log-list">
                    <div
                        v-for="(log, i) in state.logs"
                        :key="i"
                        class="log-item"
                        :class="log.level"
                    >
                        <span class="log-time">{{ log.time }}</span>
                        <span class="log-msg">{{ log.msg }}</span>
                    </div>
                </div>
            </div>
        </div>
    </section>
</template>

<script setup>
    import { reactive, onBeforeUnmount } from 'vue';
    import { ElMessage } from 'element-plus';
    import { Check, Loading, Download, UploadFilled } from '@element-plus/icons-vue';

    import ReturnLink from '@/components/ReturnLink.vue';

    import { pollTask, submitTask } from '@/services/fcolTasks';

    const state = reactive({
        selectedFile: null,
        enableRepair: false,
        apiBase: '',
        isProcessing: false,
        uploadTaskId: '',
        repairTaskId: '',
        quantizeTaskId: '',
        downloadUrl: '',
        logs: [],
        steps: {
            upload: 'idle',
            repair: 'idle',
            quantize: 'idle',
            download: 'idle'
        },
        errors: {
            upload: '',
            repair: '',
            quantize: ''
        }
    });

    let job;
    onBeforeUnmount(() => job?.abort());

    const fileAction = {
        handleFileSelect(uploadFile) {
            const file = uploadFile.raw;
            if (!file) return;
            if (!file.name.toLowerCase().endsWith('.glb')) {
                ElMessage.error('请上传 .glb 格式的模型文件');
                return;
            }
            job?.abort();
            state.isProcessing = false;
            state.selectedFile = file;
            progressAction.resetAll();
            progressAction.addLog(
                `已选择文件: ${file.name}（${(file.size / 1024 / 1024).toFixed(2)} MB）`
            );
        }
    };

    const progressAction = {
        addLog(msg, level = 'info') {
            const now = new Date();
            const time = now.toLocaleTimeString('zh-CN', { hour12: false });
            state.logs.push({ time, msg, level });
        },

        getStatusText(status) {
            const map = {
                idle: '等待中',
                running: '处理中...',
                done: '已完成',
                error: '失败'
            };
            return map[status] || status;
        },

        getStepClass(step) {
            return { [`step-${state.steps[step]}`]: true };
        },

        resetAll() {
            state.uploadTaskId = '';
            state.repairTaskId = '';
            state.quantizeTaskId = '';
            state.downloadUrl = '';
            state.steps.upload = 'idle';
            state.steps.repair = 'idle';
            state.steps.quantize = 'idle';
            state.steps.download = 'idle';
            state.errors.upload = '';
            state.errors.repair = '';
            state.errors.quantize = '';
            state.logs = [];
        }
    };

    const taskAction = {
        getBaseUrl() {
            const base = state.apiBase.trim().replace(/\/+$/, '');
            return base || '';
        },

        async uploadFile(base, signal) {
            state.steps.upload = 'running';
            progressAction.addLog('正在上传文件...');

            const formData = new FormData();
            formData.append('file', state.selectedFile);

            const taskId = await submitTask(base, 'upload', formData, signal);
            signal.throwIfAborted();
            state.uploadTaskId = taskId;
            state.steps.upload = 'done';
            progressAction.addLog(`上传成功，Task ID: ${taskId}`);
            return taskId;
        },

        async submitRepair(base, signal, inputTaskId) {
            state.steps.repair = 'running';
            progressAction.addLog('正在提交修复任务...');

            const taskId = await submitTask(base, 'repair', { input_task_id: inputTaskId }, signal);
            signal.throwIfAborted();
            state.repairTaskId = taskId;
            progressAction.addLog(`修复任务已提交，Task ID: ${taskId}，等待处理...`);

            const result = await pollTask(base, taskId, signal);
            signal.throwIfAborted();
            state.steps.repair = 'done';
            progressAction.addLog('网格修复完成');
            return result;
        },

        async submitQuantize(base, signal, inputTaskId) {
            state.steps.quantize = 'running';
            progressAction.addLog('正在提交量化任务（默认模式，输出 FCOL）...');

            const taskId = await submitTask(
                base,
                'quantize',
                { input_task_id: inputTaskId },
                signal
            );
            signal.throwIfAborted();
            state.quantizeTaskId = taskId;
            progressAction.addLog(`量化任务已提交，Task ID: ${taskId}，等待处理...`);

            const result = await pollTask(base, taskId, signal);
            signal.throwIfAborted();
            state.steps.quantize = 'done';
            progressAction.addLog('颜色量化完成，FCOL 文件已生成');
            return result;
        },

        async startProcess() {
            if (!state.selectedFile || state.isProcessing) return;
            job?.abort();
            const controller = new AbortController();
            job = controller;
            const { signal } = controller;
            const base = taskAction.getBaseUrl();

            state.isProcessing = true;
            progressAction.resetAll();

            try {
                // Step 1: 上传
                const taskId = await taskAction.uploadFile(base, signal);
                let currentTaskId = taskId;

                // Step 2: 修复（可选）
                if (state.enableRepair) {
                    const repairResult = await taskAction.submitRepair(base, signal, currentTaskId);
                    currentTaskId = repairResult.task_id;
                }

                // Step 3: 量化
                const quantizeResult = await taskAction.submitQuantize(base, signal, currentTaskId);

                signal.throwIfAborted();
                // Step 4: 下载
                state.steps.download = 'done';
                if (quantizeResult.output?.download_url) {
                    state.downloadUrl = `${base}${quantizeResult.output.download_url}`;
                    progressAction.addLog(`FCOL 文件下载链接: ${state.downloadUrl}`);
                    ElMessage.success('FCOL 文件生成成功！');
                } else {
                    progressAction.addLog('量化完成但未返回下载链接', 'warn');
                    ElMessage.warning('量化完成，但未获取到下载链接');
                }
            } catch (err) {
                if (signal.aborted) return;
                console.error('处理失败:', err);
                const currentStep =
                    Object.keys(state.steps).find((key) => state.steps[key] === 'running') ??
                    'upload';
                state.steps[currentStep] = 'error';
                state.errors[currentStep] = err.message;
                progressAction.addLog(`处理失败: ${err.message}`, 'error');
                ElMessage.error('处理失败: ' + err.message);
            } finally {
                if (job === controller) state.isProcessing = false;
            }
        }
    };
</script>

<style lang="scss" scoped>
    .fcol-page {
        width: 100%;
        height: 100%;
        display: flex;
        overflow: hidden;
        background: #f5f7fa;

        .config-panel {
            width: 420px;
            flex-shrink: 0;
            background: #fff;
            border-right: 1px solid #e8ecf0;
            overflow-y: auto;
            display: flex;
            flex-direction: column;

            .panel-block {
                padding: 16px 28px;

                .block-label {
                    font-size: 13px;
                    font-weight: 600;
                    color: #4a4a6a;
                    margin-bottom: 12px;
                }

                .option-row {
                    display: flex;
                    align-items: center;
                    gap: 12px;

                    .option-hint {
                        font-size: 12px;
                        color: #aaa;
                    }
                }

                .start-btn {
                    width: 100%;
                    height: 48px;
                    font-size: 15px;
                    font-weight: 600;
                    border-radius: 12px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border: none;

                    &:hover:not(:disabled) {
                        background: linear-gradient(135deg, #5a6fd6, #6a3f96);
                    }

                    &:disabled {
                        opacity: 0.5;
                    }
                }
            }
        }

        .progress-panel {
            flex: 1;
            overflow-y: auto;
            display: flex;
            flex-direction: column;

            .panel-header {
                padding: 28px 36px 0;

                .panel-title {
                    font-size: 20px;
                    font-weight: 700;
                    color: #1a1a2e;
                }
            }

            .steps-container {
                padding: 24px 36px;
                display: flex;
                flex-direction: column;
                gap: 2px;

                .step-item {
                    display: flex;
                    gap: 16px;
                    padding: 16px 20px;
                    border-radius: 14px;
                    background: #fff;
                    border: 1px solid #e8ecf0;
                    margin-bottom: 10px;
                    transition: all 0.25s;

                    &.step-running {
                        border-color: #667eea;
                        background: #f8f9ff;
                        box-shadow: 0 2px 12px rgba(102, 126, 234, 0.12);
                    }

                    &.step-done {
                        border-color: #52c41a;
                        background: #f6ffed;
                    }

                    &.step-error {
                        border-color: #ff4d4f;
                        background: #fff2f0;
                    }

                    .step-dot {
                        width: 36px;
                        height: 36px;
                        border-radius: 50%;
                        background: #e8ecf0;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        flex-shrink: 0;
                        font-size: 14px;
                        font-weight: 700;
                        color: #8c8c8c;
                        transition: all 0.25s;

                        .step-num {
                            line-height: 1;
                        }

                        .done-icon {
                            color: #52c41a;
                            font-size: 18px;
                        }

                        .loading-icon {
                            color: #667eea;
                            font-size: 18px;
                            animation: spin 1s linear infinite;
                        }
                    }

                    .step-running .step-dot {
                        background: rgba(102, 126, 234, 0.12);
                    }

                    .step-done .step-dot {
                        background: rgba(82, 196, 26, 0.12);
                    }

                    .step-error .step-dot {
                        background: rgba(255, 77, 79, 0.1);
                    }

                    .step-content {
                        flex: 1;
                        min-width: 0;

                        .step-header {
                            display: flex;
                            align-items: center;
                            justify-content: space-between;
                            margin-bottom: 4px;

                            h3 {
                                font-size: 14px;
                                font-weight: 600;
                                color: #1a1a2e;
                            }

                            .step-status {
                                font-size: 12px;
                                padding: 3px 10px;
                                border-radius: 10px;
                                background: #f0f0f0;
                                color: #8c8c8c;

                                &.running {
                                    background: rgba(102, 126, 234, 0.12);
                                    color: #667eea;
                                }

                                &.done {
                                    background: rgba(82, 196, 26, 0.12);
                                    color: #52c41a;
                                }

                                &.error {
                                    background: rgba(255, 77, 79, 0.1);
                                    color: #ff4d4f;
                                }
                            }
                        }

                        .step-error {
                            font-size: 12px;
                            color: #ff4d4f;
                            margin-top: 4px;
                        }

                        .step-detail {
                            font-size: 12px;
                            color: #aaa;
                            font-family: monospace;
                        }

                        .download-link {
                            display: inline-flex;
                            align-items: center;
                            gap: 6px;
                            margin-top: 8px;
                            padding: 8px 16px;
                            background: linear-gradient(135deg, #667eea, #764ba2);
                            color: #fff;
                            border-radius: 10px;
                            font-size: 13px;
                            font-weight: 600;
                            text-decoration: none;
                            transition: all 0.2s;

                            &:hover {
                                transform: translateY(-1px);
                                box-shadow: 0 4px 12px rgba(102, 126, 234, 0.35);
                            }
                        }
                    }
                }
            }

            .log-section {
                padding: 0 36px 28px;

                .block-label {
                    font-size: 13px;
                    font-weight: 600;
                    color: #4a4a6a;
                    margin-bottom: 10px;
                }

                .log-list {
                    background: #1a1b26;
                    border-radius: 12px;
                    padding: 14px 18px;
                    max-height: 240px;
                    overflow-y: auto;
                    font-family: 'Courier New', monospace;
                    font-size: 12px;

                    .log-item {
                        display: flex;
                        gap: 10px;
                        padding: 4px 0;
                        color: rgba(255, 255, 255, 0.65);
                        line-height: 1.6;

                        &.error .log-msg {
                            color: #ff6b6b;
                        }

                        &.warn .log-msg {
                            color: #fbbf24;
                        }

                        .log-time {
                            color: rgba(255, 255, 255, 0.3);
                            flex-shrink: 0;
                        }
                    }
                }
            }
        }
    }

    // Upload 样式
    .fcol-upload {
        width: 100%;

        :deep(.el-upload-dragger) {
            width: 100%;
            border-radius: 14px;
            border: 2px dashed #d9d9d9;
            background: #fafafa;
            transition: all 0.25s;
            padding: 28px 20px;

            &:hover {
                border-color: #667eea;
                background: #f8f9ff;
            }
        }

        :deep(.el-upload) {
            width: 100%;
        }

        .upload-inner {
            text-align: center;

            .upload-icon {
                font-size: 40px;
                color: #c0c4cc;
                margin-bottom: 12px;
            }

            .upload-text {
                display: block;
                font-size: 14px;
                color: #4a4a6a;
                margin-bottom: 6px;

                .file-name {
                    color: #667eea;
                    font-weight: 600;
                }
            }

            .upload-hint {
                font-size: 12px;
                color: #bbb;
            }
        }
    }

    @keyframes spin {
        from {
            transform: rotate(0deg);
        }
        to {
            transform: rotate(360deg);
        }
    }
</style>
