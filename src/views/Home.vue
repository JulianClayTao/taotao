<template>
    <div class="home-page">
        <div class="page-header">
            <h1 class="page-title">工具列表</h1>
            <p class="page-subtitle">选择一个工具开始使用</p>
        </div>
        <div class="tools-grid">
            <router-link v-for="tool in tools" :key="tool.path" :to="tool.path" class="tool-card">
                <div class="tool-icon">
                    <el-icon :size="32"><component :is="tool.icon" /></el-icon>
                </div>
                <div class="tool-info">
                    <h3 class="tool-name">{{ tool.name }}</h3>
                    <p class="tool-desc">{{ tool.description }}</p>
                </div>
                <div class="tool-arrow">
                    <el-icon><ArrowRight /></el-icon>
                </div>
            </router-link>
        </div>
    </div>
</template>

<script setup>
    import { Brush, ArrowRight, Document, View, Monitor } from '@element-plus/icons-vue';

    const tools = [
        {
            name: '3D模型颜色量化',
            description: '上传GLB模型，将贴图颜色量化为指定数量的色彩，支持4/6/8/12色',
            path: '/color-quantization',
            icon: Brush
        },
        {
            name: '生成 FCOL 文件',
            description: '上传GLB模型，自动量化并生成FCOL格式文件，支持可选网格修复',
            path: '/fcol-generate',
            icon: Document
        },
        {
            name: 'FCOL 模型查看器',
            description: '上传GLB模型和FCOL文件，按颜色分组渲染3D模型，支持多方案切换与面分布查看',
            path: '/fcol-viewer',
            icon: View
        },
        {
            name: 'OpenSCAD 查看器',
            description: '编写或上传OpenSCAD脚本，实时编译并渲染3D模型',
            path: '/scad-viewer',
            icon: Monitor
        }
    ];
</script>

<style lang="scss" scoped>
    .home-page {
        padding: 48px 40px;
        height: 100%;
        overflow-y: auto;

        .page-header {
            margin-bottom: 36px;

            .page-title {
                font-size: 26px;
                color: #1a1a2e;
                font-weight: 700;
            }

            .page-subtitle {
                margin-top: 8px;
                font-size: 14px;
                color: #8c8c8c;
            }
        }

        .tools-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
            gap: 20px;

            .tool-card {
                background: #fff;
                border-radius: 14px;
                padding: 24px 28px;
                display: flex;
                align-items: center;
                gap: 20px;
                transition: all 0.25s ease;
                border: 1px solid #e8ecf0;
                cursor: pointer;

                &:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.08);
                    border-color: #667eea;

                    .tool-icon {
                        background: linear-gradient(135deg, #667eea, #764ba2);
                    }

                    .tool-arrow {
                        opacity: 1;
                        transform: translateX(0);
                    }
                }

                .tool-icon {
                    width: 56px;
                    height: 56px;
                    border-radius: 14px;
                    background: linear-gradient(135deg, #6b7fd7, #8e6ec5);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: #fff;
                    flex-shrink: 0;
                    transition: background 0.25s ease;
                }

                .tool-info {
                    flex: 1;

                    .tool-name {
                        font-size: 16px;
                        color: #1a1a2e;
                        font-weight: 600;
                        margin-bottom: 4px;
                    }

                    .tool-desc {
                        font-size: 13px;
                        color: #8c8c8c;
                        line-height: 1.5;
                    }
                }

                .tool-arrow {
                    color: #667eea;
                    opacity: 0;
                    transform: translateX(-8px);
                    transition: all 0.25s ease;
                }
            }
        }
    }
</style>
