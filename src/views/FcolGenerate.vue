<template>
    <section class="fcol-page tool-layout" aria-label="生成 FCOL 文件">
        <!-- 生成任务 -->
        <header
            ><ReturnLink inline /><h2>生成 FCOL 文件</h2><span class="format">GLB → FCOL</span
            ><span class="render-status">服务器处理</span></header
        >

        <!-- 左侧配置面板 -->
        <div class="config-panel">
            <!-- 上传区域 -->
            <div class="panel-block">
                <p class="block-label">源文件</p
                ><el-upload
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
                        <div class="upload-hint">{{
                            state.selectedFile
                                ? (state.selectedFile.size / 1048576).toFixed(2) + ' MB'
                                : '支持 GLB 模型'
                        }}</div>
                    </div>
                </el-upload>
            </div>

            <!-- 可选修复 -->
            <div class="panel-block">
                <p class="block-label">预处理选项</p>
                <div class="option-row">
                    <el-checkbox v-model="state.enableRepair" :disabled="state.isProcessing"
                        >生成前修复网格</el-checkbox
                    >
                    <span class="option-hint">适用于有破面或孔洞的模型。</span>
                </div>
            </div>

            <!-- 服务器地址 -->
            <div class="panel-block">
                <p class="block-label">服务器地址</p>
                <el-input
                    v-model="state.apiBase"
                    :disabled="state.isProcessing"
                    aria-label="服务器地址"
                    placeholder="留空使用默认代理"
                    clearable
                /><p class="option-hint">开始生成后，模型会上传至此服务。</p>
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

        <!-- 任务进度与下载 -->
        <div class="progress-panel"
            ><div class="task-body">
                <div class="panel-header">
                    <div
                        ><h2>处理进度</h2
                        ><p>{{
                            state.selectedFile?.name || '选择模型后，点击左侧按钮开始生成。'
                        }}</p></div
                    >
                    <ModelSpecimen kind="layers" />
                </div>
                <ol class="steps-container" aria-live="polite">
                    <li
                        v-for="(step, index) in steps"
                        :key="step.id"
                        class="step-item"
                        :class="'step-' + state.steps[step.id]"
                    >
                        <span class="step-dot">
                            <el-icon v-if="state.steps[step.id] === 'done'"><Check /></el-icon>
                            <el-icon
                                v-else-if="state.steps[step.id] === 'running'"
                                class="is-loading"
                                ><Loading
                            /></el-icon>
                            <template v-else>{{ index + 1 }}</template>
                        </span>
                        <div class="step-content">
                            <h3>{{ step.label }}</h3>
                            <p v-if="state.errors[step.id]" class="step-error">{{
                                state.errors[step.id]
                            }}</p>
                            <p v-else-if="step.taskId">任务 ID · {{ step.taskId }}</p>
                            <p v-else-if="!state.downloadUrl || step.id !== 'download'">{{
                                step.description
                            }}</p>
                            <a
                                v-else
                                :href="state.downloadUrl"
                                class="download-link"
                                target="_blank"
                                rel="noopener"
                                ><el-icon><Download /></el-icon>下载 FCOL 文件</a
                            > </div
                        ><span class="step-status">{{
                            progressAction.getStatusText(state.steps[step.id])
                        }}</span>
                    </li></ol
                >

                <!-- 日志区域 -->
                <div class="log-section">
                    <p class="block-label">处理日志</p>
                    <p v-if="!state.logs.length" class="empty-log">暂无记录</p>
                    <div v-else class="log-list">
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
        </div></section
    >
</template>

<script setup>
    import { computed, reactive, onBeforeUnmount } from 'vue';
    import { ElMessage } from 'element-plus';
    import { Check, Loading, Download, UploadFilled } from '@element-plus/icons-vue';

    import ReturnLink from '@/components/ReturnLink.vue';
    import ModelSpecimen from '@/components/ModelSpecimen.vue';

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
            quantize: '',
            download: ''
        }
    });

    let job;
    const steps = computed(() => {
        const list = [
            {
                id: 'upload',
                label: '上传模型',
                description: '提交 GLB 文件并创建任务',
                taskId: state.uploadTaskId
            }
        ];
        if (state.enableRepair)
            list.push({
                id: 'repair',
                label: '修复网格',
                description: '检查并修复模型表面',
                taskId: state.repairTaskId
            });
        list.push(
            {
                id: 'quantize',
                label: '颜色量化',
                description: '计算每个面的颜色分组',
                taskId: state.quantizeTaskId
            },
            { id: 'download', label: '获取 FCOL 文件', description: '处理完成后在这里下载' }
        );
        return list;
    });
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
            state.errors.download = '';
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
                if (quantizeResult.output?.download_url) {
                    state.steps.download = 'done';
                    state.downloadUrl = `${base}${quantizeResult.output.download_url}`;
                    progressAction.addLog(`FCOL 文件下载链接: ${state.downloadUrl}`);
                    ElMessage.success('FCOL 文件生成成功！');
                } else {
                    state.steps.download = 'error';
                    state.errors.download = '服务未返回下载链接';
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
        .option-row {
            display: grid;
        }
        .progress-panel {
            background: var(--ui-base);
        }
        .task-body {
            max-width: 900px;
            margin: 0 auto;
            padding: clamp(18px, 3vw, 48px);
        }
        .panel-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 20px;
            padding: 0 20px 0 26px;
            border-radius: 12px;
            background: linear-gradient(115deg, #fff3df, #ffe2c2);
            h2 {
                font-size: 23px;
                color: #6d330b;
            }
            p {
                margin-top: 8px;
                overflow-wrap: anywhere;
                color: #84491f;
            }
            .specimen {
                width: 144px;
                height: 120px;
                flex: none;
            }
        }
        .steps-container,
        .log-section {
            margin-top: 20px;
            border-radius: 12px;
            border: 1px solid var(--ui-line);
            background: white;
            padding: 6px 24px;
        }
        .step-item {
            display: flex;
            align-items: center;
            position: relative;
            gap: 18px;
            padding: 18px 0;
            &:not(:last-child)::after {
                content: '';
                position: absolute;
                left: 17px;
                height: calc(100% - 36px);
                top: calc(50% + 18px);
                border-left: 2px solid var(--ui-line);
            }
            .step-dot,
            .step-status {
                display: grid;
                place-items: center;
                background: var(--ui-raised);
                color: var(--ui-muted);
            }
            .step-dot {
                width: 36px;
                height: 36px;
                border-radius: 50%;
                font: 700 16px var(--arcade-mono);
                flex: none;
            }
            .step-content {
                flex: 1;
                overflow-wrap: anywhere;
            }
            h3 {
                font-size: 16px;
            }
            p,
            .download-link {
                margin-top: 6px;
                font-size: 13px;
                color: var(--ui-muted);
            }
            .step-status {
                padding: 5px 10px;
                border-radius: 6px;
                font-size: 12px;
            }
            .download-link {
                display: inline-flex;
                align-items: center;
                gap: 7px;
            }
            &.step-running :is(.step-dot, .step-status) {
                color: var(--ui-accent);
                background: var(--ui-selected);
            }
            &.step-done :is(.step-dot, .step-status) {
                background: #d8f5e8;
                color: #09684f;
            }
            &.step-error :is(.step-dot, .step-status) {
                color: #ac2931;
                background: #ffe5e5;
            }
            .step-error {
                color: #ac2931;
            }
        }
        .log-section {
            padding-block: 20px;
        }
        .empty-log,
        .log-list {
            color: var(--ui-muted);
            font-size: 13px;
        }
        .log-list {
            max-height: 28vh;
            overflow: auto;
            font: 13px/1.9 var(--arcade-mono);
            .log-item {
                display: flex;
                gap: 14px;
                overflow-wrap: anywhere;
                &.error {
                    color: #ac2931;
                }
                &.warn {
                    color: var(--ui-accent);
                }
                .log-time {
                    flex: none;
                }
            }
        }
    }
</style>
