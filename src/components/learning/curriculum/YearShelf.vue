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
                <b>{{ item.name }}</b>
                <small>{{ item.aim }}</small>
                <span
                    class="toy"
                    data-entry-point
                    aria-hidden="true"
                    :style="{ backgroundPosition: toyPositions[item.id] }"
                ></span>
                <span class="enter" aria-hidden="true"
                    ><el-icon><Right /></el-icon
                ></span>
            </RouterLink>
        </div>
    </section>

    <!-- 按需加载全年级课表和作品，书架首屏不引入数学题库 -->
    <YearMap v-if="mapOpen" :year="year" :initial="mapTab" @close="catalogAction.close" />
</template>
<script setup>
    import { ref, computed, defineAsyncComponent } from 'vue';
    import { useRoute, useRouter } from 'vue-router';
    import { Right } from '@element-plus/icons-vue';

    import { lessons } from '@/config/learning';
    import { goals, paths, years, outcomes, validYear } from '@/config/curriculum/paths';
    import { saveYear, selectedYear } from '@/services/learning/years';
    import { journeys } from '@/config/curriculum/journeys';
    import { readYearStars } from '@/services/learning/lessonLog';

    // 图集两行四列，按学科定位，调整入口顺序时插画仍跟随对应学科。
    const toyPositions = {
        english: 'left top',
        reading: '33.333% top',
        numbers: '66.667% top',
        laboratory: 'right top',
        projects: 'left bottom',
        music: '33.333% bottom',
        art: '66.667% bottom',
        hobbies: 'right bottom'
    };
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
        .years {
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
            gap: clamp(10px, 0.85vw, 14px);
        }
        .subject {
            --surface: linear-gradient(
                155deg,
                white 10%,
                color-mix(in srgb, var(--light) 55%, white)
            );
            --hill: color-mix(in srgb, var(--tone) 9%, var(--light));
            display: grid;
            grid-template-columns: 1fr auto;
            grid-template-rows: auto 1fr auto;
            row-gap: 4px;
            padding: clamp(11px, 0.9vw, 14px);
            padding-bottom: 9px;
            border: 1px solid color-mix(in srgb, var(--tone) 14%, white);
            border-radius: 13px;
            color: var(--tone);
            box-shadow:
                0 2px 0 #28483e0a,
                0 4px 10px #28483e06;
            background:
                radial-gradient(ellipse 84% 39% at -7% 118%, var(--hill) 98%, transparent),
                radial-gradient(ellipse 103% 38% at 103% 104%, var(--light) 98%, transparent),
                var(--surface);

            b,
            small {
                grid-column: 1/-1;
            }
            b {
                font-size: clamp(19px, 1.45vw, 22px);
                line-height: 1.22;
                letter-spacing: 0.03em;
                color: color-mix(in srgb, var(--tone) 70%, #132b37);
            }
            small {
                // 给年级目标预留两行，切换年级时插画位置不变。
                min-height: 2.84em;
                color: #476068;
                font-size: clamp(13px, 0.99vw, 14px);
                line-height: 1.42;
                text-wrap: balance;
            }
            .toy {
                grid-area: 3/2;
                width: clamp(62px, 4.9vw, 76px);
                aspect-ratio: 1;
                margin-right: -4px;
                background-image: url('@/assets/learning/subjectToys.webp');
                background-size: 400% 200%;
                background-repeat: no-repeat;
                mask-image: radial-gradient(closest-corner, #000 69%, transparent 96%);
            }
            .enter {
                grid-area: 3/1;
                align-self: end;
                display: grid;
                place-items: center;
                width: 30px;
                aspect-ratio: 1;
                margin-bottom: 4px;
                border-radius: 50%;
                background: #ffffffeb;
                box-shadow: 0 1px 4px #18463e14;
                font-size: 18px;
            }
            &:focus-visible {
                outline: 3px solid var(--tone);
                outline-offset: 2px;
            }
            &:is(:hover, :focus-visible) {
                border-color: color-mix(in srgb, var(--tone) 50%, white);
                box-shadow: 0 6px 14px #214e4614;
                .enter {
                    background: var(--tone);
                    color: white;
                }
            }
            @media (prefers-reduced-motion: no-preference) {
                .toy,
                .enter {
                    transition: transform 0.24s ease;
                }
                &:is(:hover, :focus-visible) {
                    .toy {
                        transform: translateY(-2px) rotate(5deg);
                    }
                    .enter {
                        transform: translateX(2px);
                    }
                }
                &:active {
                    transform: scale(0.98);
                }
            }
        }
        @media (max-width: 1140px) {
            .subjects {
                grid-template-columns: repeat(4, minmax(0, 1fr));
            }
            .subject {
                grid-template-rows: auto auto;
                column-gap: 5px;
                padding-block: 15px;
                background:
                    radial-gradient(ellipse 43% 106% at 105% 98%, var(--light) 98%, transparent),
                    var(--surface);
                .enter {
                    display: none;
                }
                b,
                small {
                    grid-column: 1;
                }
                .toy {
                    width: clamp(48px, 6vw, 68px);
                    grid-area: 1/2/3;
                    align-self: center;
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
                gap: 8px;
            }
            .subject {
                display: flex;
                flex-direction: column-reverse;
                gap: 5px;
                align-items: center;
                padding: 8px 3px;
                border-radius: 10px;
                background:
                    radial-gradient(ellipse 108% 53% at 16% 2%, var(--light) 98%, transparent),
                    var(--surface);
                .toy {
                    width: clamp(40px, 11.8vw, 58px);
                    margin: 0;
                }
                b {
                    font-size: clamp(14px, 3.9vw, 17px);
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
