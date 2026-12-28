<template>
    <!-- 年级入口与原来的自选专题独立并存 -->
    <section class="year-lab" aria-label="成长实验室">
        <div class="year-heading"
            ><h2>成长实验室 <small>试验区</small></h2>
            <button class="choose-plan" aria-haspopup="dialog" @click="catalogAction.plan"
                >我的路线</button
            >
            <button class="open-map" aria-haspopup="dialog" @click="mapOpen = true"
                ><svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linejoin="round"
                >
                    <path d="M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17" /></svg
                >学习地图</button
            >
            <div class="years" role="group" aria-label="选择年级">
                <button
                    v-for="(name, i) in years"
                    :key="name"
                    :aria-pressed="i === year"
                    @click="catalogAction.select(i)"
                    >{{ name }}</button
                >
            </div></div
        >
        <div class="trail"
            ><p>{{ goals[year] }} <span>· 本阶段 56 课与项目</span></p>
            <RouterLink
                :to="trailUrl"
                class="subject-link"
                @click.capture="emit('open', $event, trailUrl)"
                >跨学科 · {{ trail.at(-1)[1] }}　{{ progress }}/5　{{
                    progress === 5 ? '再体验' : '去探索'
                }}
                ›</RouterLink
            ></div
        >

        <!-- 返回时由学习馆恢复滚动位置和键盘焦点 -->
        <div class="subjects">
            <RouterLink
                v-for="item in subjects"
                :key="item.id"
                :to="item.url"
                class="subject"
                :style="{ '--tone': item.ink, '--light': item.tint }"
                @click.capture="emit('open', $event, item.url)"
            >
                <svg v-if="item.id === 'music'" viewBox="0 0 90 90" aria-hidden="true">
                    <g fill="#a358ce" stroke="#793486" stroke-width="2">
                        <path d="M22 67V19L73 8V60H65V29L30 37V67Z" />
                        <ellipse cx="18" cy="68" rx="15" ry="11" />
                        <ellipse cx="61" cy="60" rx="15" ry="11" />
                    </g>
                    <path d="M38 49l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#f49922" />
                </svg>
                <svg v-else-if="item.id === 'hobbies'" viewBox="0 0 90 90" aria-hidden="true">
                    <g
                        v-for="(fill, i) in ['#ffb743', '#4ca9c7']"
                        :key="i"
                        :transform="i ? 'translate(62 54) scale(.84)' : 'translate(30 32)'"
                    >
                        <g :fill="fill" stroke="#285568" stroke-width="2">
                            <path
                                d="M-6 -29H6L8 -22L15 -18L22 -20L29 -8L22 -3V4L29 9L22 21L15 18L8 22L6 29H-6L-8 22L-15 18L-22 21L-29 9L-22 4V-3L-29 -8L-22 -20L-15 -18L-8 -22Z"
                            />
                            <circle r="12" fill="#e9f9ef" />
                        </g>
                    </g>
                </svg>
                <LessonToy v-else :index="item.toy" />
                <div
                    ><b>{{ item.name }} <span data-entry-point>›</span></b
                    ><small>{{ item.aim }}</small></div
                >
            </RouterLink>
        </div>
    </section>

    <!-- 按需加载全年级课表和作品，书架首屏不引入数学题库 -->
    <YearMap v-if="mapOpen" :year="year" :initial="mapTab" @close="catalogAction.close" />
</template>
<script setup>
    import { ref, computed, defineAsyncComponent } from 'vue';
    import { useRoute, useRouter } from 'vue-router';

    import LessonToy from '../LessonToy.vue';

    import { lessons } from '@/config/learning';
    import { goals, paths, years, outcomes, validYear } from '@/config/curriculum/paths';
    import { saveYear, selectedYear } from '@/services/learning/years';
    import { journeys } from '@/config/curriculum/journeys';
    import { readYearStars } from '@/services/learning/lessonLog';

    const mathGoals = [
        '从实物学数与形',
        '用十格理解进退位',
        '用分组认识乘除',
        '分数、面积与统计',
        '小数、运算律与角',
        '方程、体积与可能性',
        '比例、圆与百分数'
    ];
    const YearMap = defineAsyncComponent(() => import('./YearMap.vue'));
    const math = lessons.find((item) => item.id === 'numbers');
    const router = useRouter();
    const route = useRoute();
    const initial = ['review', 'show', 'plan'].includes(route.query.map)
        ? route.query.map
        : 'courses';
    const mapTab = ref(initial);
    const mapOpen = ref(initial !== 'courses');
    const year = ref(Number(validYear(route.query.year) ? route.query.year : selectedYear()));
    const emit = defineEmits(['open']);
    const trail = computed(() => journeys[year.value]);
    const solved = computed(() =>
        trail.value.map(([course, title]) => readYearStars(course, year.value).includes(title))
    );
    const progress = computed(() => solved.value.filter(Boolean).length);
    const trailUrl = computed(() => {
        const index = Math.max(0, solved.value.indexOf(false));
        return '/learn/' + trail.value[index][0] + '?year=' + year.value + '&trip=' + index;
    });
    const subjects = computed(() => {
        const list = paths.map((path, i) => ({
            ...path,
            aim: outcomes[year.value][i],
            url: '/learn/' + path.id + '?year=' + year.value
        }));
        list.splice(2, 0, {
            ...math.artwork,
            id: math.id,
            name: '数学',
            url: math.path + '?year=' + year.value,
            aim: mathGoals[year.value]
        });
        return list;
    });
    const catalogAction = {
        plan() {
            mapTab.value = 'plan';
            mapOpen.value = true;
            router.replace({ query: { ...route.query, map: 'plan', year: String(year.value) } });
        },
        close() {
            mapOpen.value = false;
            mapTab.value = 'courses';
            if (route.query.map)
                router.replace({
                    path: route.path,
                    query: { ...route.query, map: undefined, year: undefined, focus: undefined }
                });
        },

        select(index) {
            year.value = index;
            saveYear(String(index));
        }
    };
</script>
<style scoped lang="scss">
    .year-lab {
        margin-top: clamp(12px, 2vh, 22px);
        .year-heading,
        .years,
        .subject {
            display: flex;
            align-items: center;
            gap: 8px;
        }
        .year-heading {
            justify-content: space-between;
            flex-wrap: wrap;
            h2 {
                font-size: clamp(20px, 1.65vw, 26px);
                small {
                    display: inline-block;
                    vertical-align: middle;
                    color: #775115;
                    background: #ffecb8;
                    border-radius: 6px;
                    font: 700 12px/1.5 sans-serif;
                    padding: 1px 8px;
                }
            }
        }
        .choose-plan,
        .open-map {
            display: flex;
            align-items: center;
            gap: 5px;
            background: #23668d;
            color: white;
            font: 700 14px/1.2 sans-serif;
            min-height: 40px;
            padding: 7px 14px;
            cursor: pointer;
            border-radius: var(--control-radius);
            border: none;
            margin-right: auto;
            svg {
                width: 18px;
            }
            &:hover {
                background: #1c5477;
            }
        }
        .choose-plan {
            margin-right: 0;
            background: #146f60;
            &:hover {
                background: #115346;
            }
        }
        .years {
            button {
                background: white;
                color: #235452;
                border: 1px solid #c8e1d7;
                border-radius: var(--control-radius);
                font: 700 clamp(13px, 1.1vw, 17px)/1.2 sans-serif;
                padding: 7px clamp(10px, 1.2vw, 20px);
                min-height: 40px;
                &:is([aria-pressed='true'], :hover) {
                    background: #197869;
                    color: white;
                    border-color: #197869;
                }
            }
        }
        p {
            font-size: 14px;
            color: #46676b;
            margin: 6px 0 10px;
        }
        .trail {
            display: flex;
            align-items: center;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 4px;
            margin: 6px 0 10px;
            p {
                margin: 0;
            }
            a {
                border-radius: var(--control-radius);
                color: #136553;
                background: #ddf4e9;
                font: 700 14px/1.4 sans-serif;
                padding: 7px 14px;
                &:hover {
                    text-decoration: underline;
                }
            }
        }
        .subjects {
            display: grid;
            grid-template-columns: repeat(8, minmax(0, 1fr));
            gap: 12px;
        }
        .subject {
            color: var(--tone);
            border-radius: var(--curve);
            padding: 10px 8px;
            gap: 6px;
            flex-direction: column;
            text-align: center;
            background: linear-gradient(
                125deg,
                var(--light),
                color-mix(in srgb, var(--light) 52%, white)
            );
            box-shadow: 0 3px color-mix(in srgb, var(--tone) 15%, white);
            svg {
                width: clamp(54px, 8vh, 83px);
                flex-shrink: 0;
                filter: drop-shadow(0 3px 2px #28382d14);
            }
            b {
                display: flex;
                gap: 5px;
                justify-content: center;
                font-size: clamp(18px, 1.5vw, 24px);
                line-height: 1.1;
            }
            div {
                flex: 1;
            }
            small {
                display: block;
                text-wrap: balance;
                font-size: clamp(12px, 1vw, 15px);
                line-height: 1.42;
                margin-top: 5px;
            }
            &:hover {
                outline: 2px solid var(--tone);
            }
        }
        @media (max-width: 1000px) {
            .subjects {
                gap: 6px;
            }
            .subject {
                padding: 8px;
                flex-direction: column;
                text-align: center;
                svg {
                    width: 58px;
                }
                b {
                    justify-content: center;
                    gap: 4px;
                }
            }
        }
        @media (max-width: 760px) {
            .year-heading {
                gap: 5px;
                h2 {
                    font-size: 18px;
                    margin-right: auto;
                }
            }
            .choose-plan,
            .open-map {
                margin-right: 0;
                font-size: 13px;
                padding-inline: 9px;
            }
            .years {
                width: 100%;
                gap: 3px;
                button {
                    flex: 1;
                    min-width: 0;
                    padding: 6px 3px;
                    white-space: nowrap;
                    font-size: clamp(11px, 3.2vw, 14px);
                }
            }
            .subjects {
                grid-template-columns: repeat(4, minmax(0, 1fr));
            }
            .subject {
                padding: 7px 4px;
                border-radius: 12px;
                svg {
                    width: 42px;
                }
                b {
                    font-size: 15px;
                    span {
                        display: none;
                    }
                }
                small {
                    display: none;
                }
            }
            p {
                font-size: 12px;
            }
        }
        @media (max-width: 350px) {
            .years {
                flex-wrap: wrap;
                gap: 5px;
                button {
                    flex-basis: 21%;
                    padding: 6px 8px;
                    font-size: 13px;
                }
            }
        }
        @media (max-width: 370px) {
            .year-heading h2 small,
            .open-map svg {
                display: none;
            }
            p span {
                display: none;
            }
        }
    }
</style>
