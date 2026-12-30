<template>
    <!-- 课题可以直接打开，原有的整门课程入口仍在下方 -->
    <section v-if="matches.length" class="finder" aria-label="匹配的课题">
        <header>
            <h3>直达课堂</h3>
            <span role="status">{{ filtered.length }} 课</span>
            <select v-model="grade" aria-label="筛选年级" @change="limit = pageSize">
                <option value="">全部年级</option>
                <option
                    v-for="(name, i) in years"
                    :key="name"
                    :value="String(i)"
                    :disabled="!counts[i]"
                >
                    {{ name }} · {{ counts[i] }}
                </option>
            </select>
        </header>

        <!-- 同名课题以学段与学科区分，摘要来自教材原文 -->
        <div class="choices">
            <RouterLink
                v-for="item in shown"
                :key="item.path"
                class="topic"
                :style="{ '--light': item.tint, '--ink': item.ink }"
                :to="item.path"
                @click.capture="emit('open', $event, item.path, { grade, limit })"
            >
                <div
                    ><em>{{ item.label }} · {{ item.subject }}</em
                    ><b>{{ item.title }}</b></div
                >
                <p>{{ item.excerpt }}</p>
                <span data-entry-point aria-hidden="true">›</span>
            </RouterLink>
        </div>
        <button v-if="filtered.length > limit" class="more" @click="limit += pageSize">
            再看 {{ Math.min(pageSize, filtered.length - limit) }} 课 ↓
        </button>
    </section>

    <!-- 无匹配时给孩子可点击的例子 -->
    <div v-else-if="!hasCourses" class="ideas">
        <p role="status">没有找到这节课。试试课名、英文单词，或选一个发现。</p>
        <button v-for="term in ideas" :key="term" @click="emit('search', term)">{{ term }}</button>
    </div>
</template>

<script setup>
    import { ref, watch, computed, onMounted } from 'vue';
    import { useRouter } from 'vue-router';

    import { lessons } from '@/config/learning';
    import { questions, activities, topicMatcher } from '@/config/maker/catalog';
    import { years, validYear } from '@/config/curriculum/paths';
    import { findTopics } from '@/utils/learning/topicSearch';

    const props = defineProps({
        keyword: { type: String, required: true },
        hasCourses: Boolean,
        saved: Object
    });
    const pageSize = 6;
    const ideas = ['影子', '齿轮', 'rabbit', '分数', '编织'];
    const router = useRouter();
    const initial = props.saved?.keyword === props.keyword ? props.saved : null;
    const grade = ref(validYear(initial?.grade) ? initial.grade : '');
    const limit = ref(
        Number.isInteger(initial?.limit) && initial.limit >= pageSize ? initial.limit : pageSize
    );
    const emit = defineEmits(['open', 'ready', 'search']);
    const matches = computed(() => {
        const results = findTopics(props.keyword);
        const matchesSearch = topicMatcher(props.keyword);
        for (const [id, items] of [
            ['maker', activities],
            ['why', questions]
        ]) {
            for (const item of items) {
                if (!matchesSearch(item)) continue;
                const { year, title } = item;
                const isWhy = id === 'why';
                results.push({
                    id,
                    year,
                    title,
                    subject: isWhy ? '十万个为什么' : '小小创造家',
                    label: years[year],
                    excerpt: item.group.name + ' · ' + (isWhy ? item.project.title : item.supply),
                    link: { name: id, query: { topic: item.id } }
                });
            }
        }
        return results;
    });
    const counts = computed(() => {
        const totals = years.map(() => 0);
        for (const item of matches.value) totals[item.year]++;
        return totals;
    });
    const filtered = computed(() => {
        if (!grade.value || !counts.value[grade.value]) return matches.value;
        return matches.value.filter((item) => item.year === Number(grade.value));
    });
    const shown = computed(() =>
        filtered.value.slice(0, limit.value).map((item) => {
            const { tint, ink } = lessons.find((lesson) => lesson.id === item.id).artwork;
            return { ...item, tint, ink, path: router.resolve(item.link).fullPath };
        })
    );

    watch(
        () => props.keyword,
        () => {
            grade.value = '';
            limit.value = pageSize;
        }
    );

    onMounted(() => emit('ready'));
</script>

<style scoped lang="scss">
    .finder.finder,
    .ideas.ideas {
        border: 1px solid #d8e9e1;
        border-radius: var(--curve);
        background: #edf7f1;
        padding: clamp(10px, 1.4vw, 20px);
        margin-bottom: 18px;
        color: #1d4e49;
        button {
            min-height: 40px;
            padding: 7px 15px;
            border: 1px solid #b7dbd2;
            border-radius: var(--control-radius);
            background: white;
            color: #14675b;
            font-family: inherit;
            font-size: 15px;
            font-weight: 700;
            cursor: pointer;
            &:hover {
                background: #d9f3e7;
                color: #14675b;
            }
        }
    }
    .ideas {
        padding: 32px 15px;
        text-align: center;
        button {
            margin: 12px 4px 0;
        }
    }
    .finder {
        header,
        .topic div {
            display: flex;
            align-items: center;
            gap: 9px;
        }
        header {
            margin-bottom: 12px;
            span {
                margin-top: 0;
                min-height: 0;
                font-size: 14px;
            }
            select {
                width: 9em;
                min-width: 0;
                margin-left: auto;
                font-size: 15px;
            }
        }
        .choices {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
            gap: 10px;
        }
        .topic {
            min-width: 0;
            display: grid;
            grid-template-columns: minmax(0, 1fr) auto;
            gap: 6px 8px;
            align-content: center;
            padding: 14px;
            color: #193e49;
            background: white;
            box-shadow: 0 3px 0 #2953420d;
            border-radius: 11px;
            &:hover,
            &:focus-visible {
                outline: 2px solid var(--ink);
            }
            div {
                flex-wrap: wrap;
                gap: 5px 9px;
            }
            em {
                font-size: 13px;
                font-weight: 700;
                font-style: normal;
                border-radius: 8px;
                padding: 4px 8px;
                background: var(--light);
                color: var(--ink);
                white-space: nowrap;
            }
            b {
                font-size: 18px;
            }
            p {
                font-size: 15px;
                color: #51666d;
                overflow-wrap: anywhere;
            }
            span {
                grid-area: 1 / 2 / 3 / 3;
                align-self: center;
                color: var(--ink);
                font: 700 24px/1 system-ui;
            }
        }
        .more {
            display: block;
            margin: 14px auto 0;
        }
        @media (max-width: 560px) {
            header {
                gap: 5px;
                h3 {
                    font-size: 16px;
                }
                select {
                    font-size: 14px;
                }
            }
            .topic {
                padding: 11px;
                b {
                    font-size: 16px;
                }
                p {
                    font-size: 14px;
                }
            }
        }
    }
</style>
