<template>
    <!-- 学习目录和活动共用纸色背景与像素边框 -->
    <section class="school" :class="directory ? ['directory', layout] : 'activity'">
        <div class="sheet">
            <header class="lesson-heading">
                <ReturnLink v-if="!directory" inline to="/learn" label="返回学习馆" />

                <!-- 像素校景页眉与课程操作栏 -->
                <div v-if="directory" class="campus">
                    <h1 data-entry-receiver
                        ><img
                            src="@/assets/learning/academyTitle.png"
                            :alt="title"
                            width="249"
                            height="87"
                    /></h1>
                </div>
                <h1 v-else>{{ title }}</h1>
                <h2 v-if="directory" class="chapter">启蒙学习</h2>
                <div v-if="directory" class="directory-search"><slot name="settings" /></div>
                <div v-if="directory" class="view-switch" role="group" aria-label="目录布局">
                    <button
                        v-for="option in layouts"
                        :key="option.value"
                        type="button"
                        :aria-pressed="layout === option.value"
                        @click="layoutAction.select(option.value)"
                    >
                        <el-icon aria-hidden="true"><component :is="option.icon" /></el-icon
                        >{{ option.label }}
                    </button>
                </div>
            </header>
            <slot v-if="!directory" name="settings" />

            <!-- 目录按所选视图展示，课程正文和辅助区随屏宽排列 -->
            <slot v-if="directory" :layout="layout" />
            <div v-else class="lesson-spread">
                <div class="lesson-main"><slot /></div>
                <aside class="lesson-side" :aria-label="toolsLabel">
                    <slot name="tools" />
                </aside>
            </div>
        </div>
    </section>
</template>
<script setup>
    import { ref, onBeforeMount } from 'vue';
    import { Grid, List, Notebook } from '@element-plus/icons-vue';

    import ReturnLink from '@/components/ReturnLink.vue';

    const props = defineProps({
        title: { type: String, required: true },
        directory: Boolean,
        toolsLabel: { type: String, default: '工具' }
    });
    const layouts = [
        { value: 'shelf', label: '书架', icon: Notebook },
        { value: 'grid', label: '卡片', icon: Grid },
        { value: 'list', label: '列表', icon: List }
    ];
    const storageKey = 'taotao.learn.layout';
    const layout = ref(layouts[0].value);

    onBeforeMount(() => {
        if (!props.directory) return;
        try {
            const saved = localStorage.getItem(storageKey);
            if (layouts.some((option) => option.value === saved)) layout.value = saved;
        } catch {
            // 浏览器禁用存储时使用默认版式。
        }
    });

    const layoutAction = {
        select(value) {
            if (layout.value === value) return;
            layout.value = value;
            try {
                localStorage.setItem(storageKey, value);
            } catch {
                // 当前页内仍可自由切换。
            }
        }
    };
</script>
<style scoped lang="scss">
    .school {
        height: 100%;
        overflow: auto;
        scrollbar-width: none;
        color-scheme: light;
        color: #203f3c;
        background:
            radial-gradient(#98a58555 0.85px, transparent 0.9px) 0 0/10px 10px,
            #f5f1dd;
        .sheet {
            width: min(var(--catalog-width), 100%);
            margin: auto;
            padding-inline: var(--catalog-gutter);
        }
        .lesson-heading {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 12px;
            margin-bottom: 24px;
            .workspace-return {
                background: #fff9df;
                border: 2px solid #678364;
                border-radius: 3px;
                box-shadow: 2px 2px #acb99a;
                color: #31543d;
                &:is(:hover, :focus-visible) {
                    background: #dce9c7;
                }
            }
        }
        h1 {
            font-size: clamp(32px, 5vw, 62px);
            letter-spacing: 0.04em;
            line-height: 1.1;
        }
        .view-switch {
            display: inline-flex;
            align-items: center;
            padding: 3px;
            gap: 2px;
            margin-left: auto;
            border: 1px solid #8ea080;
            border-radius: 7px;
            background: #ebe7cd;
            button {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 5px;
                padding: 7px 9px;
                min-height: 36px;
                font-size: 13px;
                border: 0;
                background: transparent;
                &:is(:hover, :focus-visible, [aria-pressed='true']) {
                    background: #315f4e;
                    color: #fffbea;
                }
            }
        }
        &.directory {
            color: #fff4d6;
            background:
                radial-gradient(ellipse at 70% 0%, #35395877, transparent 68%),
                repeating-conic-gradient(#8286a91a 0 25%, transparent 0 100%) 0 0 / 5px 5px,
                #1b2036;
            .sheet {
                height: 100%;
                display: flex;
                flex-direction: column;
                padding-block: clamp(8px, 1.3vh, 14px) 0;
            }
            .lesson-heading {
                display: grid;
                grid-template-columns: minmax(0, 1fr) minmax(170px, 260px) auto;
                gap: 12px 14px;
                margin-bottom: 0;
                .campus {
                    position: relative;
                    isolation: isolate;
                    grid-column: 1 / -1;
                    display: flex;
                    align-items: center;
                    overflow: hidden;
                    min-height: clamp(66px, 10vh, 92px);
                    padding: 4px clamp(14px, 2vw, 30px);
                    border: 2px solid #615773;
                    border-bottom-color: #ad9575;
                    background: linear-gradient(95deg, #1d2846, #2d3b64);
                    image-rendering: pixelated;
                    box-shadow:
                        inset 0 0 0 2px #e1ca9d42,
                        0 4px #10172b;
                    &::before,
                    &::after {
                        content: '';
                        position: absolute;
                        pointer-events: none;
                        z-index: -1;
                    }
                    &::before {
                        inset: 0 0 0 auto;
                        width: min(82%, 830px);
                        background: url('@/assets/learning/campus.webp') center 53% / cover
                            no-repeat;
                        mask-image: linear-gradient(90deg, transparent, black 24%);
                    }
                    &::after {
                        left: 48%;
                        top: 68%;
                        width: 3px;
                        height: 3px;
                        background: #fff2a2;
                        box-shadow:
                            38px -23px #fff6bb,
                            88px 12px #ffd459,
                            130px -37px #fff2a2,
                            -46px 18px #ffcd7b;
                        @media (prefers-reduced-motion: no-preference) {
                            animation: campus-lights 3.8s steps(5, end) infinite alternate;
                        }
                    }
                    h1 {
                        line-height: 1;
                        img {
                            display: block;
                            width: clamp(116px, 12vw, 166px);
                            height: auto;
                            filter: drop-shadow(3px 4px #322b4e);
                        }
                    }
                }
                .chapter {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    font-size: clamp(18px, 2vw, 26px);
                    letter-spacing: 0.06em;
                    &::before {
                        content: '';
                        width: 18px;
                        height: 22px;
                        background: linear-gradient(90deg, #c38f56 0 3px, #ffdd91 3px);
                        clip-path: polygon(
                            0 0,
                            100% 0,
                            100% 100%,
                            75% 100%,
                            75% 80%,
                            50% 80%,
                            50% 65%,
                            30% 65%,
                            30% 80%,
                            0 80%
                        );
                    }
                }
                .view-switch {
                    gap: 4px;
                    padding: 4px;
                    background: #10192c;
                    border: 2px solid #55617a;
                    border-radius: 0;
                    box-shadow: 2px 3px #121528;
                    button {
                        color: #e1e2da;
                        border-radius: 0;
                        &:is(:hover, :focus-visible) {
                            background: #37455c;
                        }
                        &:focus-visible {
                            outline: 2px solid #ffdf8e;
                        }
                        &[aria-pressed='true'] {
                            color: #30253b;
                            background: #ffda90;
                            box-shadow: inset 0 -3px #d6a367;
                        }
                    }
                }
                @media (max-width: 620px) {
                    grid-template-columns: minmax(0, 1fr) auto;
                    gap: 8px 6px;
                    .campus {
                        grid-row: 1;
                        min-height: 58px;
                        padding-inline: 10px;
                        h1 img {
                            width: clamp(98px, 23vw, 130px);
                        }
                    }
                    .directory-search {
                        grid-area: 1 / 2;
                        justify-self: end;
                        position: relative;
                        width: clamp(138px, 32vw, 186px);
                        margin-right: 8px;
                    }
                    .chapter {
                        gap: 5px;
                        font-size: 16px;
                        letter-spacing: 0;
                        &::before {
                            width: 10px;
                            height: 15px;
                        }
                    }
                    .view-switch {
                        gap: 0;
                        padding: 2px;
                        button {
                            gap: 3px;
                            padding: 6px;
                        }
                    }
                }
                @media (max-height: 520px) {
                    .campus {
                        min-height: 46px;
                    }
                    .campus h1 img {
                        width: 105px;
                    }
                }
            }
        }
        &.activity {
            .sheet {
                padding-block: clamp(14px, 3.8vw, 46px) 36px;
            }
            .lesson-heading {
                flex-wrap: wrap;
                justify-content: flex-start;
                column-gap: clamp(12px, 2vw, 24px);
                padding-bottom: 16px;
                border-bottom: 2px solid #afbb9b;
                margin-bottom: clamp(16px, 3vw, 32px);
                .workspace-return {
                    min-height: 42px;
                }
            }
            h1 {
                font-size: clamp(23px, 3vw, 37px);
            }
            .lesson-spread {
                display: grid;
                grid-template-columns: minmax(0, 1fr) clamp(220px, 26%, 288px);
                background: #fffbeb;
                border: 1px solid #98aa8e;
                border-radius: 12px;
                box-shadow:
                    0 3px #d6d6bc,
                    0 4px #a3b298;
            }
            .lesson-side {
                min-width: 0;
                padding: clamp(16px, 2.4vw, 28px);
                border-left: 1px dashed #aeb8a0;
                :deep(h2) {
                    font-size: 19px;
                    margin: 0 0 16px;
                }
            }
            .lesson-main {
                min-width: 0;
                padding: clamp(16px, 3vw, 36px);
            }
            :deep(button),
            :deep(select) {
                min-height: 44px;
            }
            :deep(button:focus-visible),
            :deep(select:focus-visible) {
                outline: 3px solid #34674e;
                outline-offset: 2px;
            }
            @media (max-width: 720px) {
                .lesson-spread {
                    grid-template-columns: minmax(0, 1fr);
                }
                .lesson-side {
                    border-left: 0;
                    border-top: 1px dashed #aeb8a0;
                }
            }
        }
        @media (max-width: 620px) {
            .lesson-heading .view-switch {
                margin-left: 0;
            }
            &.activity .lesson-heading {
                row-gap: 10px;
            }
        }
        :deep(button),
        :deep(select) {
            font: inherit;
            color: #244239;
            background: #fffbea;
            border: 2px solid #5a705b;
            border-radius: 4px;
            padding: 8px 14px;
            cursor: pointer;
        }
        :deep(button:hover),
        :deep(button:focus-visible),
        :deep(button[aria-pressed='true']) {
            background: #235949;
            color: #fffbea;
        }
        :deep(button:disabled) {
            opacity: 0.5;
            cursor: default;
        }
        :deep([role='status']) {
            min-height: 24px;
            margin-top: 12px;
            color: #385b48;
        }
    }
    @keyframes campus-lights {
        from {
            opacity: 0.24;
            transform: translate(0, 4px);
        }
        to {
            opacity: 1;
            transform: translate(7px, -5px);
        }
    }
</style>
