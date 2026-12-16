<template>
    <!-- 分关选题和课内进度 -->
    <section class="methods" :class="{ progressive }">
        <h2
            >{{ courseTitle }}
            <small
                >★ {{ starCount }} /
                {{ progressive ? strategy.cards.length : course.items.length }}</small
            ></h2
        >

        <!-- 短屏使用原生选单，为动画演示留出高度 -->
        <div class="pickers">
            <select
                :aria-label="progressive ? '选择关卡' : '选择方法'"
                :value="strategy.number"
                @change="emit('open', path.groups[$event.target.selectedIndex].first)"
            >
                <option v-for="entry in path.groups" :key="entry.kind" :value="entry.number"
                    >{{ entry.name }}{{ entry.remaining.length ? '' : ' ✓' }}</option
                >
            </select>
            <select
                aria-label="选择题目"
                :value="section.at"
                @change="emit('open', strategy.cards[$event.target.selectedIndex])"
            >
                <option v-for="(entry, i) in strategy.cards" :key="entry.key" :value="entry.key"
                    >第{{ i + 1 }}题{{ section.stars.includes(entry.key) ? ' ★' : '' }}</option
                >
            </select>
        </div>

        <!-- 按方法或关卡选题，已完成的题目标星 -->
        <div class="strategies">
            <button
                v-for="entry in path.groups"
                :key="entry.name"
                :aria-pressed="entry === strategy"
                :aria-label="entry.name"
                @click="entry !== strategy && emit('open', entry.first)"
                >{{ entry.name
                }}<small v-if="progressive && !entry.remaining.length">✓</small></button
            >
        </div>
        <p>{{ item.hint || strategy.hint }}</p>
        <div class="levels" role="group" :aria-label="course.name + '题目'">
            <button
                v-for="(entry, i) in strategy.cards"
                :key="entry.key"
                :aria-label="'第' + (i + 1) + '题'"
                :aria-pressed="entry.key === section.at"
                @click="emit('open', entry)"
                >{{ i + 1 }}<small v-if="section.stars.includes(entry.key)">★</small></button
            >
        </div>
        <div class="voice"
            ><button :aria-pressed="sound" @click="emit('sound')"
                >声音{{ sound ? '开' : '关' }}</button
            ><small>{{ speechError || progressHint }}</small></div
        >
    </section>
</template>
<script setup>
    import { computed } from 'vue';

    const props = defineProps({
        course: { type: Object, required: true },
        path: { type: Object, required: true },
        item: { type: Object, required: true },
        section: { type: Object, required: true },
        sound: Boolean,
        speechError: String
    });
    const emit = defineEmits(['open', 'sound']);
    const progressive = computed(() => props.course.progressive);
    const strategy = computed(() => props.path.group);
    const courseTitle = computed(() => {
        if (!progressive.value) return '心算小课堂';
        return '第' + strategy.value.number + '关 · ' + strategy.value.title;
    });
    const starCount = computed(() => {
        if (!progressive.value) return props.section.stars.length;
        return strategy.value.cards.length - strategy.value.remaining.length;
    });
    const progressHint = computed(() => {
        if (!progressive.value || strategy.value.remaining.length) return '跟着算、自己算都能摘星';
        if (props.section.stars.length === props.course.items.length) return '八关全部通过啦！';
        return '这一关的星星集齐啦！';
    });
</script>
<style scoped lang="scss">
    section.methods {
        display: grid;
        gap: var(--gap);
        align-content: center;
        height: 100%;
        h2,
        .voice {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 4px;
        }
        h2 small {
            font-size: 16px;
            color: #9c571b;
        }
        .strategies,
        .levels {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 7px;
        }
        button {
            padding-inline: 2px;
            font-size: clamp(14px, 1.25vw, 19px);
            position: relative;
        }
        p {
            font-size: clamp(15px, 1.25vw, 19px);
            line-height: 1.5;
            background: #e0f6ea;
            border-radius: 15px;
            padding: 10px;
        }
        .levels {
            grid-template-columns: repeat(4, minmax(0, 1fr));
            small {
                position: absolute;
                right: 0;
                top: 0;
                color: #ffa923;
                font-size: 12px;
            }
        }
        &.progressive {
            h2 {
                font-size: clamp(16px, 1.45vw, 21px);
            }
            .strategies small {
                position: absolute;
                top: 2px;
                right: 4px;
                color: #be6c14;
            }
            @media (max-height: 755px) {
                p {
                    display: none;
                }
                gap: 8px;
                button {
                    min-height: 37px;
                }
            }
            .strategies button[aria-pressed='true'] small {
                color: #ffe180;
            }
        }
        .pickers {
            display: none;
        }
        @media (max-height: 560px), (max-width: 760px) and (max-height: 735px) {
            .strategies,
            .levels {
                display: none;
            }
            .pickers {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: var(--gap);
                select {
                    width: 100%;
                    padding: 2px 5px;
                    background: #e5f6ef;
                    font-size: 15px;
                    color: var(--accent);
                }
            }
            @media (max-height: 520px) and (min-width: 481px) {
                .pickers {
                    grid-template-columns: 1fr;
                }
                h2 {
                    flex-wrap: wrap;
                    font-size: 14px;
                    justify-content: center;
                }
                .voice {
                    flex-direction: column;
                    text-align: center;
                }
            }
        }
        .voice button {
            flex: none;
            padding-inline: 7px;
        }
        @media (max-width: 760px) and (min-height: 521px), (max-width: 480px) {
            .strategies {
                grid-template-columns: repeat(4, minmax(0, 1fr));
                gap: 4px;
            }
            .levels {
                grid-template-columns: repeat(8, minmax(0, 1fr));
                gap: 4px;
            }
            button {
                font-size: clamp(13px, 3.5vw, 17px);
                min-height: 34px;
            }
            p {
                display: none;
            }
            .voice {
                justify-content: space-around;
            }
            h2 {
                font-size: 16px;
            }
        }
        @media (max-height: 665px) {
            gap: 5px;
            p {
                display: none;
            }
            .levels,
            .strategies {
                gap: 4px;
            }
            button {
                min-height: 29px;
                padding: 2px;
                font-size: 13px;
            }
            h2,
            h2 small {
                font-size: 14px;
            }
            .voice small {
                font-size: 11px;
            }
        }
        @media (max-height: 405px) {
            .voice small {
                display: none;
            }
            .voice button {
                flex: 1;
                min-height: 25px;
            }
        }
    }
</style>
