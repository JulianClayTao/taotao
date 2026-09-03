<template>
    <div class="app-container">
        <header class="app-header">
            <router-link to="/" class="logo">
                <span class="logo-icon">🛠</span>
                <span class="logo-text">TaoTao Tools</span>
            </router-link>
        </header>
        <main class="app-main">
            <router-view />
        </main>
    </div>
</template>

<script setup></script>

<style lang="scss" scoped>
    .app-container {
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: column;

        .app-header {
            height: 56px;
            background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
            display: flex;
            align-items: center;
            padding: 0 28px;
            flex-shrink: 0;

            .logo {
                display: flex;
                align-items: center;
                gap: 10px;

                .logo-icon {
                    font-size: 22px;
                }

                .logo-text {
                    font-size: 18px;
                    font-weight: 700;
                    color: #e0e6ed;
                    letter-spacing: 0.5px;
                }
            }
        }

        .app-main {
            flex: 1;
            overflow: hidden;
        }
    }
</style>
