<template>
    <!-- 按当前年级选创作起点，有草稿时继续编辑 -->
    <section class="studio" aria-label="创作入口">
        <h3>{{ map.works.length ? '还想做点什么？' : '选一个，开始第一件作品吧！' }}</h3>
        <nav aria-label="开始创作">
            <RouterLink
                v-for="item in studios"
                :key="item.id"
                :to="item.link"
                :style="{
                    '--tone': lessonArtwork[item.id].ink,
                    '--light': lessonArtwork[item.id].tint
                }"
            >
                <CraftPreview
                    v-if="item.pattern"
                    :code="item.pattern"
                    kind="loom"
                    :grade="map.year"
                />
                <SubjectToy v-else :id="item.id" />
                <div
                    ><b
                        >{{ item.label }} <el-icon aria-hidden="true"><Right /></el-icon
                    ></b>
                    <small>{{ item.title }}</small></div
                >
            </RouterLink>
        </nav>
        <p v-if="!map.available" role="status">部分记录无法读取，暂时只展示能打开的作品。</p>
        <p v-else-if="!map.works.length"
            >画好就会自动收藏。编好旋律后点「保存作品」，织好花纹后点「收进作品展」。</p
        >
    </section>

    <!-- 按科目筛选已有作品，与课堂共用原始作品记录 -->
    <div class="heading" v-if="map.works.length">
        <h3
            >我的作品 <span>{{ works.length }}</span></h3
        >
        <select v-if="subjects.length > 1" v-model="filter" aria-label="按学科看作品">
            <option value="">全部学科</option>
            <option v-for="item in subjects" :key="item.id" :value="item.id">{{
                item.name
            }}</option>
        </select>
    </div>
    <div v-if="works.length" class="gallery" :key="filter">
        <RouterLink
            v-for="item in works"
            :key="item.name + item.title"
            :to="item.link"
            :style="{
                '--tone': lessonArtwork[item.link.name].ink,
                '--light': lessonArtwork[item.link.name].tint
            }"
        >
            <div>
                <small>{{ item.name }}</small>
                <b>{{ item.title }}</b>
                <el-icon aria-hidden="true"><Right /></el-icon>
            </div>
            <WorkPreview :record="item.record" />
            <p v-if="item.record.writing">{{ item.record.writing }}</p>
            <p v-if="item.record.note">{{ item.record.note }}</p>
            <p v-if="item.record.evidence?.length">{{ item.record.evidence.at(-1) }}</p>
        </RouterLink>
    </div>
    <small class="note">{{ map.name }}的作品保存在这台设备上，点开就能接着做。</small>
</template>
<script setup>
    import { computed } from 'vue';
    import { useRoute, useRouter } from 'vue-router';
    import { Right } from '@element-plus/icons-vue';

    import SubjectToy from './SubjectToy.vue';
    import WorkPreview from './WorkPreview.vue';
    import CraftPreview from './CraftPreview.vue';

    import { lessonArtwork } from '@/config/learning';
    import { lessonLink } from '@/config/curriculum/paths';

    const props = defineProps({ map: { type: Object, required: true } });

    const activities = [
        { id: 'art', label: '画一画' },
        { id: 'music', label: '编旋律' },
        { id: 'hobbies', label: '织花纹' }
    ];

    const router = useRouter();
    const route = useRoute();
    const studios = computed(() => {
        const entries = [];
        for (const activity of activities) {
            const { id } = activity;
            const group = props.map.groups.find((item) => item.id === id);
            if (!group) continue;
            const lessons = group.lessons.filter((item) => id !== 'hobbies' || item.loom);
            const lesson =
                lessons.find((item) => item.hasSketch) ||
                lessons.find((item) => !item.work) ||
                lessons[0];
            if (!lesson) continue;
            const mode = id === 'art' ? undefined : 'create';
            entries.push({
                ...activity,
                title: lesson.title,
                pattern: lesson.loom,
                link: lessonLink(id, props.map.year, lesson.title, mode)
            });
        }
        return entries;
    });
    const subjects = computed(() => {
        const ids = new Set(props.map.works.map((item) => item.link.name));
        return props.map.groups.filter((group) => ids.has(group.id));
    });
    const filter = computed({
        get() {
            const id = route.query.subject;
            return subjects.value.some((item) => item.id === id) ? id : '';
        },
        set(id) {
            router.replace({ query: { ...route.query, subject: id || undefined } });
        }
    });
    const works = computed(() => {
        if (!filter.value) return props.map.works;
        return props.map.works.filter((item) => item.link.name === filter.value);
    });
</script>
<style scoped lang="scss">
    .studio,
    .gallery,
    .heading {
        h3,
        p {
            margin: 0;
        }
        h3 {
            font-size: 17px;
        }
        a {
            border-radius: var(--control-radius);
            text-decoration: none;
            border: 1px solid color-mix(in srgb, var(--tone) 15%, white);
            color: var(--ink);
            overflow-wrap: anywhere;
            &:hover {
                border-color: var(--tone);
            }
        }
        .el-icon {
            color: var(--tone);
            flex: none;
        }
    }
    .studio {
        padding: 6px 0;
        nav {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 10px;
            margin-top: 10px;
            a {
                display: flex;
                align-items: center;
                padding: 12px 10px;
                gap: 10px;
                background: linear-gradient(
                    120deg,
                    var(--light),
                    color-mix(in srgb, var(--light) 35%, white)
                );
                span,
                > svg {
                    flex: none;
                    aspect-ratio: 1;
                    width: clamp(44px, 7vw, 65px);
                }
                b {
                    display: flex;
                    gap: 6px;
                    align-items: center;
                    font-size: 17px;
                    color: var(--tone);
                }
                small {
                    display: block;
                    margin-top: 4px;
                    font-size: 13px;
                }
            }
        }
        p {
            font-size: 14px;
            color: #466564;
            line-height: 1.7;
            margin-top: 14px;
        }
    }
    .heading {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        span {
            font-size: 14px;
            padding: 3px 7px;
            color: #286251;
            background: #dff3ea;
            border-radius: 6px;
        }
        select {
            font-size: 14px;
            min-width: 106px;
        }
    }
    .gallery {
        flex: 0 1 auto;
        overflow: auto;
        min-height: 0;
        max-height: 50dvh;
        overscroll-behavior: contain;
        scrollbar-color: #a5c8c3 transparent;
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
        align-content: start;
        padding: 3px;
        &:has(> a:only-child) {
            grid-template-columns: 1fr;
        }
        a {
            padding: 12px;
            display: grid;
            align-content: start;
            grid-template-columns: minmax(0, 1fr);
            gap: 8px;
            background: color-mix(in srgb, var(--light) 32%, white);
            &:focus-visible {
                outline-offset: 0;
            }
            > div:first-child {
                display: flex;
                align-items: center;
                gap: 8px;
                small {
                    font-size: 13px;
                    flex: none;
                    color: var(--tone);
                    background: var(--light);
                    padding: 3px 6px;
                    border-radius: 6px;
                }
                .el-icon {
                    margin-left: auto;
                }
            }
            p {
                display: -webkit-box;
                -webkit-line-clamp: 3;
                -webkit-box-orient: vertical;
                overflow: hidden;
                color: #43606b;
                line-height: 1.6;
            }
        }
    }
    .note {
        font-size: 13px;
        color: #4c6870;
    }
    @media (max-width: 670px) {
        .studio nav {
            gap: 6px;
            a {
                text-align: center;
                gap: 4px;
                flex-direction: column;
                padding: 8px 3px;
                b {
                    justify-content: center;
                    gap: 2px;
                    font-size: 15px;
                }
                small {
                    font-size: 12px;
                }
            }
        }
        .gallery {
            grid-template-columns: 1fr;
        }
    }
    @media (max-height: 525px) {
        .gallery {
            overflow: visible;
            max-height: none;
            flex-shrink: 0;
        }
    }
</style>
