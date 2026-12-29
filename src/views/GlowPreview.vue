<template>
    <div class="preview-page">
        <!-- 返回目录与预览模式 -->
        <header class="view-bar">
            <ReturnLink inline /><h2>柔光渲染对照</h2>
            <nav aria-label="预览模式">
                <button
                    v-for="item in VIEWS"
                    :key="item.id"
                    type="button"
                    :aria-pressed="mode === item.id"
                    @click="mode = item.id"
                    >{{ item.label }}</button
                >
            </nav>
        </header>

        <!-- 在实际标题和可点击控件后方查看背景的可读性与交互。 -->
        <GlowBackdrop
            v-if="mode === 'interactive'"
            class="hero"
            :warm="warm"
            :drift="drift"
            v-slot="{ interactive }"
        >
            <div class="hero-copy">
                <h1>{{ warm ? '珊瑚暮光' : '海岸极光' }}</h1>
                <p>{{
                    interactive
                        ? '移动鼠标牵引光带，点击画面泛起光波。'
                        : '静态预览 · 可切换背景配色'
                }}</p>
            </div>
            <fieldset class="palette">
                <legend>背景配色</legend>
                <button
                    v-for="tone in TONES"
                    :key="tone.label"
                    :aria-pressed="tone.warm === warm"
                    @click="warm = tone.warm"
                >
                    <i :class="{ coral: tone.warm }" aria-hidden="true"></i>{{ tone.label }}
                </button>
                <button v-if="interactive" :aria-pressed="drift" @click="drift = !drift">{{
                    drift ? '停止流动' : '自动流动'
                }}</button></fieldset
            >
        </GlowBackdrop>
        <div v-else class="review"><GlowComparison /></div>
    </div>
</template>

<script setup>
    import { ref } from 'vue';

    import ReturnLink from '@/components/ReturnLink.vue';
    import GlowBackdrop from '@/components/GlowBackdrop.vue';
    import GlowComparison from '@/components/GlowComparison.vue';

    const VIEWS = [
        { id: 'interactive', label: '交互背景' },
        { id: 'compare', label: '原片对照' }
    ];
    const TONES = [
        { label: '青绿 · 海蓝', warm: false },
        { label: '冰蓝 · 珊瑚', warm: true }
    ];
    const mode = ref('interactive');
    const warm = ref(false);
    const drift = ref(false);
</script>

<style scoped lang="scss">
    .preview-page {
        display: flex;
        flex-direction: column;
        height: 100%;
        overflow: auto;
        background: var(--ui-base);
        .view-bar {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            h2 {
                font-size: 17px;
                margin-right: auto;
            }
            gap: 12px;
            padding: 10px 18px;
            background: var(--ui-panel);
            border-bottom: 1px solid var(--ui-line);
            nav {
                display: flex;
                padding: 3px;
                border: 1px solid var(--ui-line);
                border-radius: 9px;
                background: var(--ui-base);
                button {
                    padding: 7px 13px;
                    border: 0;
                    border-radius: 6px;
                    background: transparent;
                    color: var(--ui-muted);
                    cursor: pointer;
                    &[aria-pressed='true'] {
                        color: var(--ui-accent);
                        background: var(--ui-selected);
                    }
                }
            }
        }
        .hero {
            flex: 1 0 auto;
            margin: 18px;
            border-radius: 14px;
            min-height: 340px;
            display: grid;
            grid-template-rows: 1fr auto;
            place-items: center;
            padding: clamp(24px, 5vw, 72px);
            &::before {
                content: '';
                position: absolute;
                inset: 0;
                background-image: radial-gradient(circle, #d5f6ee2b 0.7px, transparent 1px);
                background-size: 26px 26px;
                mask-image: linear-gradient(transparent, #000 62%, #0005);
                pointer-events: none;
                z-index: -1;
            }
            .hero-copy {
                align-self: start;
                margin-top: clamp(36px, 14vh, 170px);
                text-align: center;
                h1 {
                    font-size: clamp(48px, 5vw, 86px);
                    line-height: 1.2;
                    letter-spacing: 0.1em;
                    text-indent: 0.1em;
                    font-weight: 620;
                    color: #f2fffb;
                    text-shadow: 0 2px 22px #082a3045;
                }
                p {
                    margin-top: 18px;
                    font-size: clamp(13px, 1.1vw, 17px);
                    color: #d0e6df;
                    line-height: 1.8;
                }
            }
            .palette {
                display: flex;
                flex-wrap: wrap;
                justify-content: center;
                padding: 12px 16px 14px;
                gap: 8px;
                border: 1px solid #354749;
                border-radius: 12px;
                background: #101a1ed9;
                legend {
                    margin: auto;
                    padding: 0 7px;
                    font-size: 12px;
                    color: var(--ui-muted);
                }
                button {
                    display: flex;
                    align-items: center;
                    gap: 7px;
                    padding: 8px 12px;
                    border: 1px solid transparent;
                    border-radius: 6px;
                    background: transparent;
                    color: var(--ui-muted);
                    cursor: pointer;
                    &[aria-pressed='true'] {
                        color: var(--ui-text);
                        border-color: var(--ui-accent);
                        background: var(--ui-selected);
                    }
                    i {
                        width: 32px;
                        height: 22px;
                        border-radius: 8px;
                        background: linear-gradient(110deg, #81c880, #4489ae);
                        &.coral {
                            background: linear-gradient(110deg, #6899f3, #e78f93);
                        }
                    }
                }
            }
        }
        .review {
            flex: 1;
            min-height: 0;
            overflow: auto;
        }
        button:focus-visible {
            outline: 2px solid var(--ui-accent);
            outline-offset: 2px;
        }
    }
</style>
