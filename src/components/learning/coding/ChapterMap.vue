<template>
    <CodeDialog
        :title="'关卡地图　★ ' + book.stars.length + ' / ' + missions.length"
        @close="emit('close')"
    >
        <!-- 章节可以自由切换，集齐本章六颗星点亮奖章 -->
        <div class="sides">
            <button
                v-for="(name, i) in ['编程基础', '机关冒险']"
                :key="i"
                :aria-pressed="page === i"
                @click="chapter = i * 6"
                >{{ name }}</button
            >
        </div>
        <nav class="regions">
            <button
                v-for="(item, i) in chapters"
                :key="item.name"
                v-show="Math.floor(i / 6) === page"
                :aria-pressed="chapter === i"
                @click="chapter = i"
            >
                <span>{{ i + 1 }}. {{ item.skill }}</span>
                <b>{{ counts[i] === lessonsPerChapter ? '🏅' : counts[i] + '/6' }}</b>
            </button>
        </nav>
        <div class="land" :style="{ '--region': chapters[chapter].color }">
            <h3>{{ chapters[chapter].name }} · {{ chapters[chapter].title }}</h3>
            <div class="pins">
                <button
                    v-for="(task, i) in tasks"
                    :key="task.name"
                    :aria-current="start + i === book.level ? 'step' : undefined"
                    @click="emit('choose', start + i)"
                >
                    <span
                        >{{ start + i + 1 }}　{{ book.stars.includes(start + i) ? '★' : '☆' }}</span
                    >
                    <strong>{{ task.name }}</strong>
                    <small>{{ mapAction.record(start + i) }}</small>
                </button>
            </div>
        </div>
        <button class="sunny" @click="emit('choose', next)">{{
            book.stars.length === missions.length
                ? '全部通关，再玩一次'
                : '继续学习 · ' + missions[next].name
        }}</button>
    </CodeDialog>
</template>
<script setup>
    import { ref, computed } from 'vue';

    import CodeDialog from './CodeDialog.vue';

    import { chapters, missions, lessonsPerChapter } from '@/config/coding';

    const props = defineProps({ book: { type: Object, required: true } });
    const chapter = ref(Math.floor(props.book.level / lessonsPerChapter));
    const emit = defineEmits(['close', 'choose']);
    const page = computed(() => Math.floor(chapter.value / 6));
    const start = computed(() => chapter.value * lessonsPerChapter);
    const tasks = computed(() => missions.slice(start.value, start.value + lessonsPerChapter));
    const counts = computed(() =>
        chapters.map(
            (_, i) => props.book.stars.filter((n) => Math.floor(n / lessonsPerChapter) === i).length
        )
    );
    const next = computed(() => {
        if (!props.book.stars.includes(props.book.level)) return props.book.level;
        const first = missions.findIndex((_, i) => !props.book.stars.includes(i));
        return Math.max(first, 0);
    });

    const mapAction = {
        record(i) {
            if (props.book.best[i]) return '最少 ' + props.book.best[i] + ' 块';
            if (props.book.stars.includes(i)) return '已完成';
            if (props.book.drafts[i]?.length) return '已存草稿';
            return '去挑战';
        }
    };
</script>
<style scoped lang="scss">
    .sides {
        display: flex;
        gap: 8px;
        button {
            flex: 1;
            min-height: 32px;
        }
    }
    .regions,
    .pins {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
        button {
            padding-inline: 2px;
            font-size: clamp(13px, 2vw, 16px);
            b {
                margin-left: 0.3em;
                font-size: 12px;
            }
        }
    }
    .land {
        border-radius: 18px;
        overflow: hidden;
        padding: 16px;
        background:
            linear-gradient(#164034bd, #2f885525),
            url('@/assets/learning/hills.webp') center/cover;
        h3 {
            color: white;
            text-align: center;
            font-size: clamp(15px, 2vw, 20px);
            margin-bottom: 12px;
        }
        .pins button {
            display: grid;
            gap: 6px;
            justify-items: center;
            background: #fffef4f5;
            color: #25534b;
            padding-block: 12px;
            box-shadow: 0 4px 0 #76533459;
            span {
                background: var(--region);
                color: white;
                border-radius: 20px;
                padding: 4px 9px;
                font-size: 13px;
            }
            small {
                font-size: 12px;
            }
            &[aria-current='step'] {
                background: #ffe19b;
                color: #613802;
            }
            &:hover {
                background: #fff1ba;
                color: #634304;
            }
        }
    }
    @media (max-width: 450px), (max-height: 520px) {
        .land {
            padding: 8px;
            .pins button {
                padding-block: 7px;
            }
        }
        .regions,
        .pins {
            gap: 6px;
            button b {
                display: block;
            }
        }
    }
</style>
