<template>
    <!-- 每次打开重读真实进度，孩子可按兴趣换方向 -->
    <section class="picks">
        <div class="banner">
            <LessonToy :index="10" />
            <div
                ><strong>{{ heading }}</strong>
                <p>{{ notice }}</p>
            </div>
        </div>
        <nav aria-label="学习兴趣">
            <button
                v-for="item in interests"
                :key="item.id"
                :aria-pressed="interest === item.id"
                @click="routeAction.select(item.id)"
                >{{ item.name }}</button
            >
        </nav>

        <div class="stops" v-if="recommendations.length">
            <RouterLink
                v-for="(item, i) in recommendations"
                :key="item.link.name"
                :to="{ name: item.link.name, query: { ...item.link.query, plan: interest } }"
                :class="{ complete: item.done, current: locked && i === next }"
                @click.capture="routeAction.depart"
                :style="{
                    '--light': artwork[item.link.name].tint,
                    '--tone': artwork[item.link.name].ink
                }"
            >
                <em>{{ item.done ? '✓' : i + 1 }}</em>
                <div
                    ><small>{{ item.name }} · {{ item.reason }}</small>
                    <b>{{ item.title }}</b>
                    <p>{{ item.hint }}</p>
                </div>
                <span>{{ item.done ? '回看' : '出发' }} ›</span>
            </RouterLink>
        </div>
        <p v-else>本年级的课都探索过啦！打开学习地图，挑一件喜欢的作品分享吧。</p>
        <footer
            ><p>{{
                locked
                    ? '明天再来，会根据你的进度安排新路线。'
                    : '先复习，再选感兴趣或探索较少的科目。'
            }}</p>
            <button v-if="locked && next === -1 && fresh.length" @click="routeAction.renew"
                >再来一轮</button
            >
            <button @click="emit('map')">学习地图</button></footer
        >
    </section>
</template>
<script setup>
    import { ref, computed } from 'vue';
    import { useRoute, useRouter } from 'vue-router';

    import LessonToy from '../LessonToy.vue';

    import { lessons } from '@/config/learning';
    import { interests, studyRoute } from '@/utils/learning/studyRoute';
    import { readRoute, startRoute } from '@/services/learning/routeLog';

    const props = defineProps({ map: { type: Object, required: true } });
    const artwork = Object.fromEntries(lessons.map((item) => [item.id, item.artwork]));
    const router = useRouter();
    const route = useRoute();
    const interest = ref(interests.find((item) => item.id === route.query.focus)?.id || 'mix');
    const saved = ref(true);
    const locked = ref(readRoute(props.map, interest.value));
    const emit = defineEmits(['map']);
    const fresh = computed(() => studyRoute(props.map, interest.value));
    const recommendations = computed(() => locked.value || fresh.value);
    const next = computed(() => recommendations.value.findIndex((item) => !item.done));
    const heading = computed(() => {
        if (!locked.value) return '今天想练什么？';
        const count = locked.value.filter((item) => item.done).length;
        if (next.value === -1) return '今天的路线走完啦！';
        return '今日足迹 · ' + count + ' / ' + locked.value.length + ' 站';
    });
    const notice = computed(() => {
        if (!saved.value || !props.map.available) return '无法保存路线，仍可照常选课。';
        if (!locked.value) return '从任意一站出发，今天都能接着走。';
        if (next.value === -1) return '挑一站，把你的发现讲给家人听吧。';
        if (locked.value[next.value].review) return '试着独立完成这道题，点亮这一站。';
        return '下一站 · ' + locked.value[next.value].title;
    });

    const routeAction = {
        depart() {
            if (!locked.value) routeAction.renew();
        },
        renew() {
            saved.value = startRoute(props.map, interest.value, fresh.value);
            if (saved.value) locked.value = readRoute(props.map, interest.value);
        },
        select(id) {
            interest.value = id;
            locked.value = readRoute(props.map, id);
            saved.value = true;
            router.replace({ query: { ...route.query, focus: id } });
        }
    };
</script>
<style scoped lang="scss">
    .picks.picks {
        display: grid;
        gap: 12px;
        p {
            margin: 0;
            font-size: 14px;
        }
        .banner,
        footer,
        nav,
        a {
            display: flex;
            gap: 10px;
            align-items: center;
        }
        .banner {
            padding: 10px 16px;
            background: linear-gradient(105deg, #d5f5ef, #fff0c8);
            border-radius: var(--curve);
            svg {
                width: 78px;
            }
            strong {
                font-size: 22px;
                color: #21544b;
            }
        }
        button {
            padding: 8px 12px;
            min-height: 42px;
            border: 1px solid #bedbd2;
            border-radius: var(--control-radius);
            color: #24574f;
            background: white;
            font: 700 15px/1.2 sans-serif;
            cursor: pointer;
            &[aria-pressed='true'] {
                background: #146d61;
                color: white;
            }
            &:hover {
                border-color: #146d61;
            }
        }
        nav button {
            flex: 1;
        }
        .stops {
            display: grid;
            gap: 9px;
        }
        a {
            padding: 13px 16px;
            gap: 16px;
            background: var(--light);
            color: var(--tone);
            border-radius: 18px;
            &.current {
                box-shadow: inset 0 0 0 2px var(--tone);
            }
            &.complete {
                background: #e2f6ea;
                color: #11644e;
                em {
                    color: white;
                    background: #168264;
                }
            }
            &:hover,
            &:focus-visible {
                outline: 2px solid var(--tone);
                outline-offset: -2px;
            }
            em {
                background: #ffffffcb;
                width: 38px;
                line-height: 38px;
                text-align: center;
                border-radius: 50%;
                font-weight: 800;
                font-style: normal;
            }
            div {
                flex: 1;
            }
            b {
                display: block;
                font-size: 19px;
            }
            p {
                color: #284855;
            }
            span {
                font-weight: 700;
                white-space: nowrap;
            }
        }
        footer {
            justify-content: space-between;
            p {
                color: #53696b;
                font-size: 13px;
            }
            button {
                flex-shrink: 0;
            }
        }
        @media (max-width: 560px) {
            gap: 8px;
            nav {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 6px;
            }
            .banner {
                padding: 7px;
                svg {
                    width: 52px;
                }
                strong {
                    font-size: 18px;
                }
            }
            a {
                gap: 6px;
                padding: 10px 8px;
                em {
                    width: 26px;
                    line-height: 26px;
                }
                b {
                    font-size: 17px;
                }
                small {
                    font-size: 12px;
                }
            }
        }
    }
</style>
