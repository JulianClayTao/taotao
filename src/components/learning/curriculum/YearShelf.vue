<template>
    <!-- 年级入口与原来的自选专题独立并存 -->
    <section class="year-lab" aria-label="成长实验室">
        <div class="year-heading">
            <div class="year-title">
                <h2>成长实验室 <small>试验区</small></h2>
                <p>{{ goals[year] }} <span>· 56 课与项目</span></p>
            </div>
            <div class="years" role="group" aria-label="选择年级">
                <button
                    v-for="(name, i) in years"
                    :key="name"
                    :aria-pressed="i === year"
                    @click="catalogAction.select(i)"
                    >{{ name }}</button
                >
            </div>
        </div>

        <!-- 学习地图的常用入口，选择年级后沿用该年级的记录 -->
        <nav class="shortcuts" :aria-label="years[year] + '学习安排'">
            <button
                v-for="item in shortcuts"
                :key="item.id"
                :class="item.id"
                aria-haspopup="dialog"
                @click="catalogAction.open(item.id)"
            >
                <el-icon aria-hidden="true"><component :is="item.icon" /></el-icon>
                {{ item.label }}
            </button>
            <RouterLink
                :to="trailUrl"
                class="subject-link"
                @click.capture="emit('open', $event, trailUrl)"
            >
                <span>跨学科</span>
                <b>{{ trail.at(-1)[1] }}</b>
                <span class="marks" aria-hidden="true">
                    <i v-for="(done, i) in solved" :key="i" :class="{ done }"></i>
                </span>
                <strong>{{ progress }}/{{ trail.length }}</strong>
                <el-icon aria-hidden="true"><Right /></el-icon>
            </RouterLink>
        </nav>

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
                <SubjectToy class="toy" data-entry-point :id="item.id" />
                <span class="enter" aria-hidden="true"
                    ><el-icon><Right /></el-icon
                ></span>
            </RouterLink>
        </div>
    </section>

    <!-- 按需加载全年级课表和作品，书架首屏不引入数学题库 -->
    <YearMap
        v-if="mapTab"
        :year="year"
        :tab="mapTab"
        @select="catalogAction.open"
        @close="catalogAction.close"
    />
</template>
<script setup>
    import { ref, computed, defineAsyncComponent } from 'vue';
    import { useRoute, useRouter } from 'vue-router';
    import { Guide, Right, Picture, StarFilled, MapLocation } from '@element-plus/icons-vue';

    import SubjectToy from './SubjectToy.vue';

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
    const shortcuts = [
        { id: 'plan', label: '我的路线', icon: Guide },
        { id: 'courses', label: '学习地图', icon: MapLocation },
        { id: 'review', label: '复习摘星', icon: StarFilled },
        { id: 'works', label: '作品展', icon: Picture }
    ];
    const tabs = [...shortcuts.map((item) => item.id), 'journey', 'show'];
    const YearMap = defineAsyncComponent(() => import('./YearMap.vue'));
    const math = lessons.find((item) => item.id === 'numbers');
    const router = useRouter();
    const route = useRoute();
    const year = ref(Number(validYear(route.query.year) ? route.query.year : selectedYear()));
    const emit = defineEmits(['open']);
    const mapTab = computed(() => {
        const tab = route.query.map;
        return tabs.includes(tab) ? tab : '';
    });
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
        open(tab) {
            const query = { ...route.query, map: tab, year: String(year.value) };
            if (tab !== 'plan') delete query.focus;
            if (tab !== 'works') delete query.subject;
            router.replace({ query });
        },

        close() {
            saveYear(String(year.value));
            router.replace({
                query: {
                    ...route.query,
                    map: undefined,
                    year: undefined,
                    focus: undefined,
                    subject: undefined
                }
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
        .year-title {
            display: flex;
            align-items: center;
            gap: 12px;
            p {
                font-size: 14px;
                color: #486867;
                margin: 0;
            }
        }
        .shortcuts {
            display: flex;
            align-items: center;
            gap: clamp(6px, 0.8vw, 14px);
            padding: 6px;
            margin: 12px 0;
            border-radius: 13px;
            background: #fefef9;
            border: 1px solid #dce8dd;
            box-shadow: 0 3px 8px #23472106;
            button,
            a {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 7px;
                border: 0;
                min-height: 42px;
                padding: 8px clamp(10px, 1vw, 18px);
                color: #21534d;
                font:
                    700 clamp(14px, 1.03vw, 16px)/1.35 'Microsoft YaHei',
                    sans-serif;
                border-radius: var(--control-radius);
                white-space: nowrap;
                cursor: pointer;
                .el-icon {
                    font-size: 19px;
                }
                &:hover,
                &:focus-visible {
                    box-shadow: inset 0 0 0 2px currentColor;
                }
            }
            .plan {
                background: #d8f2e8;
                color: #106451;
            }
            .courses {
                background: #e3f0ff;
                color: #225e8e;
            }
            .review {
                color: #884809;
                background: #ffefcb;
                .el-icon {
                    color: #ce790a;
                    font-size: 22px;
                }
            }
            .works {
                background: #f7e7f2;
                color: #8c3e71;
            }
            .subject-link {
                margin-left: auto;
                min-width: 0;
                gap: 12px;
                color: #1b6256;
                span:first-child {
                    font-size: 13px;
                    color: #526e69;
                }
                b {
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                strong {
                    font: 700 14px/1.3 system-ui;
                }
                .el-icon {
                    font-size: 16px;
                }
            }
            .marks {
                display: flex;
                gap: 3px;
                i {
                    width: 12px;
                    height: 7px;
                    border-radius: 3px;
                    background: #d5e7e1;
                }
                .done {
                    background: #19846b;
                }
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
        @media (max-width: 1270px) {
            .year-title {
                display: block;
                p {
                    margin-top: 4px;
                    font-size: 13px;
                }
            }
        }
        @media (max-width: 1080px) {
            .year-title p span,
            .shortcuts .marks {
                display: none;
            }
            .shortcuts .subject-link {
                gap: 6px;
                padding-inline: 6px;
            }
        }
        @media (max-width: 940px) {
            .year-heading {
                align-items: stretch;
            }
            .year-title {
                display: flex;
                justify-content: space-between;
                width: 100%;
            }
            .years {
                width: 100%;
                button {
                    flex: 1;
                }
            }
            .shortcuts {
                display: grid;
                grid-template-columns: repeat(4, minmax(0, 1fr));
                gap: 5px;
                .subject-link {
                    grid-column: 1/-1;
                    width: 100%;
                    background: #f0f7ef;
                    min-height: 36px;
                    padding: 6px;
                    gap: 9px;
                }
                .marks {
                    display: flex;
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
                margin-right: -4px;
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
            .year-title {
                gap: 6px;
                h2 {
                    flex: none;
                }
                p {
                    font-size: 12px;
                    margin: 0;
                    text-align: right;
                }
            }
            .shortcuts {
                margin: 8px 0;
                padding: 4px;
                button {
                    gap: 4px;
                    padding: 6px 3px;
                    font-size: 13px;
                }
                .subject-link {
                    font-size: 13px;
                }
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
        }
        @media (max-width: 540px) {
            .shortcuts {
                button {
                    flex-direction: column;
                    gap: 3px;
                    .el-icon {
                        height: 22px;
                    }
                }
                .marks i {
                    width: 8px;
                }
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
            .shortcuts .marks {
                display: none;
            }
            .shortcuts button {
                font-size: 12px;
            }
        }
    }
</style>
