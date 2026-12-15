<template>
    <CodeDialog title="成长手册" @close="emit('close')">
        <!-- 每日一题按本机日期轮换，重玩也能达成当天目标 -->
        <div class="daily">
            <div
                ><strong>{{ book.daily === day ? '今日挑战完成' : '今日挑战' }}</strong>
                <p
                    >{{ missions[today].name }} ·
                    {{ chapters[Math.floor(today / lessonsPerChapter)].skill }}</p
                >
            </div>
            <button class="sunny" @click="emit('choose', today)">{{
                book.daily === day ? '再玩一次' : '去挑战'
            }}</button>
        </div>
        <div class="stats">
            <span
                ><b>{{ book.stars.length }}</b
                >已过关</span
            >
            <span
                ><b>{{ counts.filter((n) => n === lessonsPerChapter).length }}</b
                >枚奖章</span
            >
            <span
                ><b>{{ book.projects.length }}</b
                >件作品</span
            >
            <span
                ><b>{{ week }}</b
                >天过关</span
            >
        </div>

        <!-- 家长和孩子都可以直接进入需要练习的关卡 -->
        <section class="review">
            <h3>再试一试 · {{ review.length }} 关</h3>
            <p v-if="!review.length">目前没有待练习的关卡。试试去画一座新花园吧！</p>
            <div v-else>
                <button v-for="i in review.slice(0, 3)" :key="i" @click="emit('choose', i)">{{
                    missions[i].name
                }}</button>
            </div>
        </section>
        <div class="meter">
            <button
                v-for="(chapter, i) in chapters"
                :key="chapter.name"
                @click="emit('choose', targets[i])"
            >
                {{ chapter.skill }} <b>{{ counts[i] }}/{{ lessonsPerChapter }}</b>
                <span
                    :style="{
                        '--progress': (counts[i] / lessonsPerChapter) * 100 + '%',
                        '--color': chapter.color
                    }"
                ></span>
            </button>
        </div>
        <p class="note"
            >近 7 天有 {{ week }} 天成功过关。共运行
            {{ attempts }} 次，卡住的关卡会优先推荐，过关后自动移出。记录保存在本机。</p
        >
    </CodeDialog>
</template>
<script setup>
    import { computed } from 'vue';

    import CodeDialog from './CodeDialog.vue';

    import { chapters, missions, lessonsPerChapter } from '@/config/coding';
    import { dailyLevel, calendarDay, practiceList, chapterCounts } from '@/utils/learning/coach';

    const props = defineProps({ book: { type: Object, required: true } });
    const day = calendarDay();
    const today = dailyLevel(day);
    const emit = defineEmits(['close', 'choose']);
    const counts = computed(() => chapterCounts(props.book.stars));
    const attempts = computed(() =>
        Object.values(props.book.attempts).reduce((sum, value) => sum + value, 0)
    );
    const review = computed(() => practiceList(props.book));
    const week = computed(() => props.book.days.filter((n) => n <= day && n > day - 7).length);
    const targets = computed(() =>
        chapters.map((_, i) => {
            const start = i * lessonsPerChapter;
            for (let index = start; index < start + lessonsPerChapter; index++) {
                if (!props.book.stars.includes(index)) return index;
            }
            return start;
        })
    );
</script>
<style scoped lang="scss">
    .daily,
    .stats,
    .review div {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 6px;
    }
    .daily {
        padding: 12px;
        background: linear-gradient(115deg, #c4f4da, #fff1b8);
        border-radius: 18px;
        strong {
            font-size: 19px;
        }
        p {
            font-size: 14px;
        }
    }
    .stats span {
        flex: 1;
        padding: 6px 2px;
        background: #fff4d0;
        color: #804d22;
        text-align: center;
        border-radius: 12px;
        font-size: 13px;
        b {
            display: block;
            font-size: 23px;
        }
    }
    .review {
        p {
            font-size: 14px;
        }
        div {
            margin-top: 6px;
            button {
                flex: 1;
                padding-inline: 3px;
                font-size: 14px;
            }
        }
    }
    .meter {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 7px;
        button {
            font-size: 14px;
            padding-inline: 4px;
            min-height: 40px;
            span {
                display: block;
                margin: 4px auto 0;
                width: 85%;
                height: 5px;
                background: linear-gradient(
                    90deg,
                    var(--color) var(--progress),
                    #e7eeec var(--progress)
                );
                border-radius: 6px;
            }
        }
    }
    .note {
        font-size: 13px;
        line-height: 1.5;
        color: #43665c;
    }
</style>
