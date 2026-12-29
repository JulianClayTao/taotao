<template>
    <!-- 只在出发时记下题目，星星跟随课堂里的独立完成记录 -->
    <section class="round" aria-label="复习摘星">
        <div class="sky">
            <LessonToy :index="0" />
            <div class="message" aria-live="polite">
                <h3>{{ heading }}</h3>
                <p>{{ notice }}</p>
            </div>
            <RouterLink
                v-if="next"
                class="start"
                :to="roundAction.destination(next)"
                @click.capture="roundAction.depart"
            >
                {{ locked ? '继续摘星' : '开始摘星' }}
                <el-icon aria-hidden="true"><Right /></el-icon>
            </RouterLink>
            <button v-else-if="map.reviews.length" class="start" @click="roundAction.renew"
                >再摘一轮 <el-icon aria-hidden="true"><Right /></el-icon
            ></button>
            <button class="start" v-else @click="emit('choose')"
                >去选课 <el-icon aria-hidden="true"><Right /></el-icon
            ></button>
        </div>

        <!-- 同一课的练习按原题号区分。可以换一颗星先试试 -->
        <div class="trail" v-if="stops.length">
            <component
                v-for="(item, i) in stops"
                :key="i"
                :is="item.done ? 'div' : RouterLink"
                :to="item.done ? undefined : roundAction.destination(item)"
                class="stop"
                :class="{ earned: item.done, current: next === item }"
                @click.capture="roundAction.depart"
            >
                <span class="medal" aria-hidden="true">
                    <el-icon><StarFilled /></el-icon>
                    <b v-if="!item.done">{{ i + 1 }}</b>
                </span>
                <div
                    ><small>{{ item.name }} · {{ item.detail }}</small>
                    <strong>{{ item.title }}</strong></div
                >
                <small v-if="item.done" class="success">已摘星</small>
                <el-icon aria-hidden="true"><Check v-if="item.done" /><Right v-else /></el-icon>
            </component>
        </div>

        <!-- 本轮之外也能自由挑选，题目较多时分批显示 -->
        <div v-if="others.length" class="extra">
            <h4
                >其他待复习 <span>{{ others.length }}</span></h4
            >
            <RouterLink
                v-for="item in others.slice(0, limit)"
                :key="item.link.name + item.link.query.topic"
                class="choice"
                :to="roundAction.destination(item, 'practice')"
            >
                <b>{{ item.name }}</b>
                <div
                    ><strong>{{ item.title }}</strong
                    ><small>{{ item.detail }}</small></div
                >
                <el-icon aria-hidden="true"><Right /></el-icon>
            </RouterLink>
            <button class="more" v-if="limit < others.length" @click="limit += 6">再看几项</button>
        </div>

        <!-- 到期时间从课程记录计算 -->
        <p class="upcoming" v-if="!map.reviews.length && map.upcoming">
            <el-icon aria-hidden="true"><Calendar /></el-icon>
            {{ map.upcoming.day - map.day }} 天后复习 · {{ map.upcoming.name }}《{{
                map.upcoming.title
            }}》
        </p>

        <!-- 选一节新的年级课 -->
        <div v-if="suggestions.length" class="choices">
            <h4>接下来想学什么？</h4>
            <RouterLink
                v-for="item in suggestions"
                :key="item.link.name"
                class="choice"
                :to="item.link"
                :style="{
                    '--light': lessonArtwork[item.link.name].tint,
                    '--tone': lessonArtwork[item.link.name].ink
                }"
            >
                <SubjectToy :id="item.link.name" class="toy" />
                <div
                    ><small>{{ item.name }} · {{ item.reason }}</small
                    ><strong>{{ item.title }}</strong></div
                >
                <el-icon aria-hidden="true"><Right /></el-icon>
            </RouterLink>
        </div>
    </section>
</template>
<script setup>
    import { ref, computed, shallowRef } from 'vue';
    import { RouterLink } from 'vue-router';
    import { Check, Right, Calendar, StarFilled } from '@element-plus/icons-vue';

    import LessonToy from '../LessonToy.vue';
    import SubjectToy from './SubjectToy.vue';

    import { lessonArtwork } from '@/config/learning';
    import { studyRoute, reviewRound } from '@/utils/learning/studyRoute';
    import { readRoute, startRoute } from '@/services/learning/routeLog';

    const props = defineProps({ map: { type: Object, required: true } });

    const limit = ref(6);
    const saved = ref(true);
    const locked = shallowRef(readRoute(props.map, 'stars'));

    const emit = defineEmits(['choose']);

    const fresh = computed(() => reviewRound(props.map));
    const stops = computed(() => locked.value || fresh.value);
    const next = computed(() => stops.value.find((item) => !item.done));
    const others = computed(() => {
        // 未完成的站点和清单共用同一份题目链接。
        const current = new Set(stops.value.filter((item) => !item.done).map((item) => item.link));
        return props.map.reviews.filter((item) => !current.has(item.link));
    });
    const suggestions = computed(() =>
        props.map.reviews.length ? [] : studyRoute(props.map, 'mix')
    );
    const heading = computed(() => {
        if (!stops.value.length)
            return props.map.available ? '今天没有待复习的课啦' : '来挑一节课吧';
        if (!next.value) return '集齐了 ' + stops.value.length + ' 颗星！';
        const count = stops.value.filter((item) => item.done).length;
        return '本轮摘星 · ' + count + ' / ' + stops.value.length;
    });
    const notice = computed(() => {
        if (!saved.value || !props.map.available) return '本机记录暂不可用，仍可练习。';
        if (next.value) return '任选一项，自己完成就能摘星。';
        if (props.map.reviews.length)
            return '还有 ' + props.map.reviews.length + ' 项可以练，准备好再出发。';
        if (stops.value.length) return '今天的复习完成了，给家人讲讲你的方法吧。';
        return '数学错题和到期的复习课都会出现在这里。';
    });

    const roundAction = {
        destination(item, plan = 'stars') {
            return { name: item.link.name, query: { ...item.link.query, plan } };
        },

        depart() {
            if (!locked.value) roundAction.renew();
        },

        renew() {
            saved.value = startRoute(props.map, 'stars', fresh.value);
            locked.value = saved.value ? readRoute(props.map, 'stars') : undefined;
            limit.value = 6;
        }
    };
</script>
<style scoped lang="scss">
    .round {
        display: grid;
        gap: 15px;
        min-width: 0;
        grid-template-columns: minmax(0, 1fr);
        overflow-wrap: anywhere;
        overflow-y: auto;
        grid-auto-rows: max-content;
        overscroll-behavior: contain;
        scrollbar-color: #a5c8c3 transparent;
        padding: 4px;
        margin: -4px;
        @media (max-height: 525px) {
            overflow: visible;
            flex-shrink: 0;
        }
        h3,
        h4,
        p {
            margin: 0;
        }
        h4 {
            font-size: 16px;
            display: flex;
            gap: 7px;
            align-items: center;
            span {
                font-size: 13px;
                color: #346962;
                background: #e2f4ec;
                padding: 2px 7px;
                border-radius: 7px;
            }
        }
        small {
            display: block;
            font-size: 13px;
            color: #49666e;
            line-height: 1.4;
        }
        strong {
            display: block;
            font-size: 17px;
            line-height: 1.45;
        }
        a {
            color: inherit;
            text-decoration: none;
        }
        button,
        a {
            cursor: pointer;
            touch-action: manipulation;
        }
        button {
            font: inherit;
            border: 0;
        }
        .sky {
            display: flex;
            gap: 14px;
            align-items: center;
            padding: 14px 18px;
            border-radius: var(--curve);
            background:
                radial-gradient(circle at 96% -70%, #fffbdb 22%, transparent 22.4%),
                radial-gradient(ellipse 25% 80% at 95% 148%, #fff9de 98%, transparent),
                linear-gradient(110deg, #ffe6a2, #fff4cd 55%, #ffebba);
            color: #754315;
            > svg {
                flex: none;
                width: 84px;
            }
            .message {
                flex: 1;
            }
            h3 {
                font-size: clamp(19px, 2vw, 23px);
                line-height: 1.3;
            }
            p {
                margin-top: 5px;
                font-size: 14px;
                line-height: 1.55;
            }
        }
        .start {
            display: flex;
            gap: 8px;
            justify-content: center;
            align-items: center;
            border-radius: var(--control-radius);
            min-height: 44px;
            padding: 9px 16px;
            background: #157666;
            color: white;
            font-size: 16px;
            font-weight: 700;
            box-shadow: 0 3px #0d564c;
            &:hover {
                background: #0e675b;
            }
            &:active {
                transform: translateY(2px);
                box-shadow: none;
            }
        }
        .trail,
        .extra,
        .choices {
            display: grid;
            gap: 10px;
            grid-template-columns: minmax(0, 1fr);
        }
        .stop,
        .choice {
            display: flex;
            align-items: center;
            gap: 14px;
            border-radius: var(--control-radius);
            padding: 10px 16px;
            border: 1px solid #dbe7e2;
            background: white;
            min-height: 66px;
            > .el-icon {
                flex: none;
                margin-left: auto;
                font-size: 19px;
                color: #346962;
            }
        }
        .stop {
            .medal {
                display: grid;
                place-items: center;
                flex: none;
                width: 50px;
                height: 50px;
                grid-template: 100% / 100%;
                .el-icon,
                b {
                    grid-area: 1/1;
                }
                .el-icon {
                    font-size: 58px;
                    color: #ffedb9;
                    filter: drop-shadow(0 2px #e3b955);
                }
                b {
                    position: relative;
                    color: #90530f;
                    font-size: 16px;
                    padding-top: 3px;
                }
            }
            &.current {
                background: #fff9e7;
                border-color: #f1c666;
            }
            .success {
                margin-left: auto;
                color: #206b56;
                white-space: nowrap;
                font-weight: bold;
                + .el-icon {
                    margin-left: 0;
                }
            }
            &.earned {
                background: #eef8f1;
                @media (prefers-reduced-motion: no-preference) {
                    .medal {
                        animation: collect-star 380ms ease-out;
                    }
                }
                color: #206b56;
                .medal .el-icon {
                    color: #ffc329;
                    filter: drop-shadow(0 2px #d88a19);
                }
            }
        }
        .choice {
            background: color-mix(in srgb, var(--light, #e9f4f0) 44%, white);
            border-color: color-mix(in srgb, var(--light, #dbe7e2) 90%, #49666e);
            small {
                color: var(--tone, #466a68);
            }
            .toy {
                width: 54px;
            }
            > b {
                flex: none;
                color: #31595b;
                font-size: 14px;
            }
        }
        a:is(.choice, .stop):hover {
            border-color: #1b786b;
            box-shadow: 0 2px 6px #14514712;
        }
        .more {
            padding: 10px 14px;
            color: #17575a;
            border-radius: var(--control-radius);
            background: #e2f3ec;
            font-weight: 700;
        }
        .upcoming {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 14px;
            color: #2b665e;
            .el-icon {
                font-size: 18px;
                flex: none;
            }
        }
        @media (max-width: 580px) {
            gap: 12px;
            .sky {
                display: grid;
                grid-template-columns: auto minmax(0, 1fr);
                padding: 12px 12px 15px;
                gap: 10px;
                > svg {
                    width: clamp(50px, 15vw, 72px);
                }
                p {
                    font-size: 13px;
                    margin-top: 4px;
                }
            }
            .start {
                grid-column: 1/-1;
            }
            .trail,
            .extra,
            .choices {
                gap: 8px;
            }
            .choice,
            .stop {
                padding: 9px 10px;
                gap: 10px;
                strong {
                    font-size: 16px;
                }
                .toy {
                    width: 45px;
                }
                .medal {
                    width: 40px;
                    height: 40px;
                    .el-icon {
                        font-size: 49px;
                    }
                }
            }
        }
    }
    @keyframes collect-star {
        0% {
            transform: scale(0.85) rotate(-10deg);
        }
        65% {
            transform: scale(1.1) rotate(5deg);
        }
        100% {
            transform: scale(1);
        }
    }
</style>
