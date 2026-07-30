<template>
    <div class="home-page">
        <h1 class="page-title">工具列表</h1>
        <div class="tools-grid">
            <router-link v-for="tool in tools" :key="tool.path" :to="tool.path" class="tool-card">
                <div class="tool-icon">
                    <el-icon :size="36"><component :is="tool.icon" /></el-icon>
                </div>
                <h3 class="tool-name">{{ tool.name }}</h3>
                <p class="tool-desc">{{ tool.description }}</p>
            </router-link>
        </div>
    </div>
</template>

<script setup>
    import { Brush } from '@element-plus/icons-vue';

    const tools = [
        {
            name: '3D模型颜色量化',
            description: '上传GLB模型，将贴图颜色量化为指定数量的色彩',
            path: '/color-quantization',
            icon: Brush
        }
    ];
</script>

<style lang="scss" scoped>
    .home-page {
        padding: 40px;
        height: 100%;
        overflow-y: auto;

        .page-title {
            font-size: 28px;
            color: #303133;
            margin-bottom: 32px;
        }

        .tools-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
            gap: 24px;

            .tool-card {
                background: #fff;
                border-radius: 12px;
                padding: 32px 24px;
                display: flex;
                flex-direction: column;
                align-items: center;
                text-align: center;
                transition: all 0.3s ease;
                border: 1px solid #ebeef5;
                cursor: pointer;

                &:hover {
                    transform: translateY(-4px);
                    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
                    border-color: #409eff;
                }

                .tool-icon {
                    width: 72px;
                    height: 72px;
                    border-radius: 50%;
                    background: linear-gradient(135deg, #409eff, #79bbff);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin-bottom: 16px;
                    color: #fff;
                }

                .tool-name {
                    font-size: 18px;
                    color: #303133;
                    margin-bottom: 8px;
                }

                .tool-desc {
                    font-size: 14px;
                    color: #909399;
                    line-height: 1.5;
                }
            }
        }
    }
</style>
