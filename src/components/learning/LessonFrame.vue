<template>
    <!-- 学习馆和课堂共用居中边界，课堂保留各自的操作栏 -->
    <section class="school" :class="directory ? ['directory', layout] : 'activity'">
        <div class="sheet">
            <header class="lesson-heading">
                <ReturnLink v-if="!directory" inline to="/learn" label="返回学习馆" />

                <!-- 目录标题、搜索与布局选择 -->
                <h1 v-if="directory" data-entry-receiver><LessonToy :index="11" />{{ title }}</h1>
                <h1 v-else>{{ title }}</h1>
                <button
                    v-if="!directory && remember && hasChallenge"
                    class="launch sunny"
                    aria-haspopup="dialog"
                    @click="playing = true"
                >
                    <span aria-hidden="true">★</span> 闯关
                </button>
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
                    <small v-if="temporary" role="status">进度暂时只在本页保留</small>
                </aside>
            </div>
        </div>
        <!-- 仅在孩子进入时加载挑战课，原课堂保留画布和操作状态 -->
        <ChallengeDesk v-if="playing" :course="course" @leave="playing = false" />
    </section>
</template>
<script setup>
    import { ref, watch, onBeforeMount, defineAsyncComponent } from 'vue';
    import { useRoute } from 'vue-router';
    import { Grid, List, Notebook } from '@element-plus/icons-vue';

    import LessonToy from './LessonToy.vue';
    import ReturnLink from '@/components/ReturnLink.vue';

    import { challengePaths } from '@/config/challengePaths';
    import { rememberCourse } from '@/services/learning/studyLog';

    const props = defineProps({
        title: { type: String, required: true },
        directory: Boolean,
        remember: { type: Boolean, default: true },
        bookmark: Object,
        temporary: Boolean,
        toolsLabel: { type: String, default: '工具' }
    });
    const layouts = [
        { value: 'shelf', label: '书架', icon: Notebook },
        { value: 'grid', label: '卡片', icon: Grid },
        { value: 'list', label: '列表', icon: List }
    ];
    const storageKey = 'taotao.learn.layout';
    const ChallengeDesk = defineAsyncComponent(() => import('./challenges/ChallengeDesk.vue'));
    const route = useRoute();
    const course = route.name;
    const hasChallenge = Object.hasOwn(challengePaths, course);
    const playing = ref(false);
    const layout = ref(layouts[0].value);

    watch(
        () => props.bookmark,
        (place) => {
            if (!props.directory && props.remember && typeof course === 'string') {
                rememberCourse(course, place);
            }
        },
        { immediate: true }
    );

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
    @use '@/styles/classroom';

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
        &.activity .lesson-heading:has(.launch) {
            flex-wrap: nowrap;
            gap: clamp(5px, 1vw, 14px);
            button.launch {
                font: 800 clamp(13px, 1.2vw, 18px)/1.1 var(--type);
                border-radius: 32px;
                padding-inline: clamp(6px, 1vw, 14px);
                white-space: nowrap;
                span {
                    color: #9b580c;
                }
            }
            @media (max-width: 1050px) {
                h1::before {
                    display: none;
                }
            }
            @media (max-width: 760px), (max-height: 560px) {
                h1 {
                    font-size: clamp(16px, 4.6vw, 22px);
                }
                button.launch {
                    padding-inline: 7px;
                }
            }
            @media (max-height: 560px) and (orientation: landscape) {
                h1 {
                    display: none;
                }
                .workspace-return {
                    font-size: 11px;
                    padding-inline: 4px;
                }
                button.launch {
                    font-size: 12px;
                    span {
                        display: none;
                    }
                }
            }
        }
        &.directory {
            --ink: #1f4249;
            --accent: #147466;
            font-family: 'Microsoft YaHei', 'PingFang SC', system-ui, sans-serif;
            color: var(--ink);
            background: linear-gradient(165deg, #eff9f6, #fff9ec 65%, #f5f8e9);
            overflow: hidden;
            .sheet {
                height: 100%;
                display: grid;
                grid-template-rows: auto minmax(0, 1fr);
                padding-block: clamp(10px, 1.9vh, 22px) 0;
            }
            .lesson-heading {
                display: flex;
                flex-wrap: nowrap;
                gap: clamp(12px, 1.5vw, 24px);
                margin-bottom: clamp(10px, 1.8vh, 20px);
                h1 {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    font-family: inherit;
                    font-size: clamp(27px, 2.6vw, 40px);
                    font-weight: 900;
                    white-space: nowrap;
                    svg {
                        width: clamp(44px, 6.8vh, 65px);
                        height: auto;
                    }
                }
                .directory-search {
                    margin-left: auto;
                    width: min(300px, 28vw);
                }
            }
            .view-switch {
                display: flex;
                padding: 4px;
                gap: 3px;
                border-radius: 32px;
                background: #dfefea;
                button {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 5px;
                    padding: 6px clamp(12px, 1.2vw, 19px);
                    min-height: 38px;
                    color: #385f60;
                    background: transparent;
                    font-size: 15px;
                    font-weight: 700;
                    border: 0;
                    border-radius: 30px;
                    white-space: nowrap;
                    &:is(:hover, :focus-visible) {
                        background: #ffffffa8;
                    }
                    &[aria-pressed='true'] {
                        background: #fff;
                        color: var(--accent);
                        box-shadow: 0 2px 6px #124d4321;
                    }
                }
            }
            @media (max-width: 760px) {
                .lesson-heading {
                    display: grid;
                    grid-template-columns: auto minmax(0, 1fr);
                    gap: 9px;
                    h1 {
                        gap: 6px;
                        font-size: 25px;
                        svg {
                            width: 38px;
                        }
                    }
                    .directory-search {
                        width: min(100%, 320px);
                    }
                    .view-switch {
                        grid-column: span 2;
                        justify-self: stretch;
                        padding: 3px;
                        button {
                            flex: 1;
                            min-height: 32px;
                            padding: 4px;
                            font-size: 14px;
                        }
                    }
                }
            }
            @media (max-height: 500px) and (min-width: 560px) {
                .lesson-heading {
                    display: flex;
                    h1 {
                        font-size: 21px;
                        svg {
                            width: 32px;
                        }
                    }
                    .view-switch button {
                        font-size: 13px;
                        padding: 4px 9px;
                        min-height: 32px;
                    }
                    .directory-search {
                        width: 28vw;
                    }
                }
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
</style>
