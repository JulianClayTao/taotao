<template>
    <div class="app-container">
        <!-- 品牌标识与工具页返回入口 -->
        <header class="app-header" :class="{ 'catalog-header': $route.path === '/' }">
            <router-link v-if="$route.path === '/'" to="/" class="logo">
                <span class="logo-icon" aria-hidden="true">
                    <el-icon :size="16"><Tools /></el-icon>
                </span>
                <span class="logo-text">TaoTao Tools</span>
            </router-link>

            <router-link v-else to="/" class="back-link">
                <el-icon :size="18" aria-hidden="true"><Back /></el-icon>
                返回工具库
            </router-link>
        </header>

        <!-- 当前页面 -->
        <main class="app-main" :class="{ 'tool-workspace': $route.path !== '/' }">
            <router-view />
        </main>
    </div>
</template>

<script setup>
    import { Back, Tools } from '@element-plus/icons-vue';
</script>

<style lang="scss" scoped>
    .app-container {
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: column;
        background: var(--ui-backdrop);

        &:has(> .catalog-header) {
            background:
                radial-gradient(ellipse at 84% 100%, #112c38, transparent 54%),
                linear-gradient(155deg, #0e1d2a, var(--ui-base) 60%);
        }

        .app-header {
            height: 56px;
            background: var(--ui-base);
            border-bottom: 1px solid var(--ui-line);
            display: flex;
            align-items: center;
            padding: 0 clamp(12px, 2vw, 28px);
            flex-shrink: 0;

            &.catalog-header {
                height: 48px;
                padding-inline: max(clamp(16px, 3.4vw, 52px), calc((100% - 1432px) / 2));
                gap: 18px;
                background: transparent;
                border: none;

                &::after {
                    content: '';
                    flex: 1;
                    height: 4px;
                    border-block: 1px solid var(--ui-line);
                }
            }

            a:focus-visible {
                outline: 2px solid var(--ui-accent);
                outline-offset: 3px;
            }

            .logo {
                display: inline-flex;
                align-items: center;
                gap: 10px;
                color: var(--ui-text);

                .logo-icon {
                    display: grid;
                    place-items: center;
                    width: 28px;
                    height: 29px;
                    padding-bottom: 3px;
                    border-radius: 3px;
                    clip-path: polygon(0 0, calc(100% - 5px) 0, 100% 5px, 100% 100%, 0 100%);
                    background:
                        repeating-linear-gradient(90deg, #81efe4 0 2px, #234350 2px 3px) center
                            bottom / 15px 4px no-repeat,
                        #74cdd0;
                    box-shadow: inset -2px -2px #33858d;
                    color: var(--ui-on-accent);
                }

                .logo-text {
                    font: 800 17px/1 var(--arcade-mono);
                    letter-spacing: -0.025em;
                }
            }

            .back-link {
                display: inline-flex;
                align-items: center;
                gap: 7px;
                min-height: 40px;
                padding: 0 13px;
                border: 1px solid var(--ui-line);
                border-radius: 5px;
                background: var(--ui-raised);
                box-shadow: inset -1px -2px #112232;
                color: var(--ui-text);
                font-size: 14px;
                font-weight: 600;
                white-space: nowrap;

                &:hover {
                    background: var(--ui-selected);
                    border-color: var(--ui-accent);
                }
            }
        }

        .app-main {
            flex: 1;
            overflow: hidden;
        }
    }
</style>
