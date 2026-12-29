<template>
    <aside class="inspector" aria-label="模型操作">
        <!-- 导入与替换本地模型 -->
        <section>
            <h2
                ><el-icon><FolderOpened /></el-icon>模型文件</h2
            >
            <button class="open-file" type="button" :disabled="unavailable" @click="emit('pick')">
                <el-icon><Upload /></el-icon>
                <strong>{{ file ? '更换模型文件' : '打开模型文件' }}</strong>
                <span>或拖入 3MF / STL 文件</span>
            </button>
        </section>

        <!-- 当前加载结果的文件与几何信息 -->
        <section>
            <h2
                ><el-icon><DataAnalysis /></el-icon>模型信息</h2
            >
            <p v-if="file" class="filename">{{ file.name }}</p>
            <dl>
                <div
                    ><dt>三角面</dt><dd>{{ stats?.faces.toLocaleString() ?? '—' }}</dd></div
                >
                <div
                    ><dt>实例</dt><dd>{{ stats?.instances.toLocaleString() ?? '—' }}</dd></div
                >
                <div
                    ><dt>颜色</dt><dd>{{ stats?.colors.toLocaleString() ?? '—' }}</dd></div
                >
            </dl>
        </section>

        <!-- 已加载模型的可打印针纹参数 -->
        <details v-if="file" class="knitting">
            <summary
                ><el-icon><Operation /></el-icon>针织转换</summary
            >
            <div class="fields">
                <label
                    >针距 (mm)<el-input-number
                        v-model="state.pitch"
                        aria-label="针距"
                        :min="0.1"
                        :step="0.5"
                        size="small"
                        controls-position="right"
                /></label>
                <label
                    >凸起 (mm)<el-input-number
                        v-model="state.relief"
                        aria-label="凸起"
                        :min="0.01"
                        :step="0.1"
                        size="small"
                        controls-position="right"
                /></label>
            </div>
            <el-button
                :disabled="busy || exporting"
                @click="emit('knit', { pitch: state.pitch, relief: state.relief })"
                >生成针织模型</el-button
            >
            <el-button v-if="applied" :disabled="busy || exporting" @click="emit('restore')"
                >还原模型</el-button
            >
            <p v-if="applied" class="applied"
                >当前针距 {{ applied.pitch }} mm · 凸起 {{ applied.relief }} mm</p
            >
        </details>

        <!-- 两种导出方式及数据保留范围 -->
        <section class="export-options">
            <h2
                ><el-icon><Download /></el-icon>导出</h2
            >
            <el-button
                type="primary"
                :disabled="!file || busy"
                :loading="exporting"
                @click="emit('save', 'model')"
                >导出模型</el-button
            >
            <p>标准 3MF，保留几何与显示颜色。</p>
            <template v-if="!file || hasProject">
                <el-button :disabled="!file || busy" @click="emit('save', 'project')">{{
                    applied ? '保存原始工程' : '保存完整工程'
                }}</el-button>
                <p>保留原始耗材、混色配方和切片设置。</p>
            </template>
        </section>
    </aside>
</template>

<script setup>
    import { computed, reactive } from 'vue';
    import {
        Upload,
        Download,
        Operation,
        DataAnalysis,
        FolderOpened
    } from '@element-plus/icons-vue';

    const props = defineProps({
        file: File,
        stats: Object,
        applied: Object,
        busy: Boolean,
        exporting: Boolean,
        unavailable: Boolean
    });

    const state = reactive({ pitch: 4, relief: 0.9 });
    const emit = defineEmits(['pick', 'save', 'knit', 'restore']);
    const hasProject = computed(() => /\.3mf$/i.test(props.file?.name ?? ''));
</script>

<style scoped lang="scss">
    .inspector {
        min-width: 0;
        overflow: auto;
        background: var(--ui-panel);
        border: 1px solid var(--ui-line);
        border-radius: 12px;

        max-height: 100%;
        section,
        .knitting {
            padding: clamp(14px, 2vh, 22px);
            & + section,
            & + .knitting {
                border-top: 1px solid var(--ui-line);
            }
        }
        h2,
        summary {
            display: flex;
            align-items: center;
            gap: 9px;
            line-height: 1.4;
            font-size: 15px;
            font-weight: 700;
            .el-icon {
                color: var(--ui-accent);
                font-size: 17px;
            }
        }
        .open-file {
            display: grid;
            justify-items: center;
            gap: 5px;
            width: 100%;
            margin-top: 15px;
            padding: 15px 10px;
            background: #fff7f3;
            border: 1px dashed #df9989;
            border-radius: 8px;
            color: var(--ui-text);
            font: inherit;
            cursor: pointer;
            &:hover:enabled {
                border-color: var(--ui-accent);
                background: var(--ui-selected);
            }
            &:disabled {
                opacity: 0.6;
                cursor: default;
            }
            .el-icon {
                font-size: 24px;
                color: var(--ui-accent);
            }
            strong {
                font-size: 15px;
            }
            span:not(.el-icon) {
                font-size: 12px;
                color: var(--ui-muted);
            }
        }
        .filename {
            margin-top: 12px;
            overflow-wrap: anywhere;
            font-size: 14px;
        }
        dl {
            margin-top: 12px;
            div {
                display: flex;
                justify-content: space-between;
                gap: 12px;
                padding: 9px 12px;
                background: var(--ui-base);
                margin-top: 4px;
                border-radius: 6px;
            }
            dt {
                font-size: 13px;
                color: var(--ui-muted);
            }
            dd {
                font: 600 15px var(--arcade-mono);
                color: var(--ui-text);
            }
        }
        .knitting {
            summary {
                cursor: pointer;
                &::after {
                    content: '+';
                    margin-left: auto;
                    color: var(--ui-muted);
                    font-family: var(--arcade-mono);
                }
            }
            &[open] summary::after {
                content: '−';
            }
            summary:focus-visible {
                outline: 2px solid var(--ui-accent);
            }
            .fields {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 10px;
                margin: 15px 0;
            }
            label {
                display: grid;
                gap: 6px;
                font-size: 12px;
                color: var(--ui-muted);
            }
            .el-input-number {
                width: 100%;
            }
            .applied {
                font-size: 12px;
                color: var(--ui-muted);
                margin-top: 10px;
            }
        }
        .export-options {
            .el-button {
                width: 100%;
                margin: 14px 0 0;
                min-height: 34px;
            }
            p {
                color: var(--ui-muted);
                font-size: 12px;
                line-height: 1.6;
                margin-top: 6px;
            }
        }
    }
</style>
