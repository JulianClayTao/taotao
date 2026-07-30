<template>
    <div class="app-container">
        <header class="app-header">
            <router-link to="/" class="logo">TaoTao Tools</router-link>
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
            background: #fff;
            box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
            display: flex;
            align-items: center;
            padding: 0 24px;
            flex-shrink: 0;

            .logo {
                font-size: 20px;
                font-weight: 700;
                color: #409eff;
            }
        }

        .app-main {
            flex: 1;
            overflow: hidden;
        }
    }
</style>
