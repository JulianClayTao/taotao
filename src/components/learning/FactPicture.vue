<template>
    <!-- 查口诀时用分组图展示两个因数，保留同一组数直接跳到乘除练习 -->
    <section class="fact">
        <h2>每盘 {{ item.size }} 个，摆 {{ item.groups }} 盘</h2>
        <FruitGroups :groups="item.groups" :size="item.size" :amount="item.groups" />
        <div class="links">
            <button @click="emit('practice', timesCourse.name, item.key)">练乘法</button>
            <button
                @click="
                    emit(
                        'practice',
                        divisionCourse.name,
                        item.size * item.groups + '÷' + item.groups
                    )
                "
                >练除法</button
            >
            <button :aria-pressed="sound" @click="emit('sound')"
                >声音{{ sound ? '开' : '关' }}</button
            >
        </div>
        <p>{{ speechError || '点格子听口诀。遮住答案，答对摘星。' }}</p>
    </section>
</template>
<script setup>
    import FruitGroups from './FruitGroups.vue';

    import { timesCourse, divisionCourse } from '@/config/factors';

    defineProps({ item: { type: Object, required: true }, sound: Boolean, speechError: String });
    const emit = defineEmits(['practice', 'sound']);
</script>
<style scoped lang="scss">
    section.fact {
        display: grid;
        height: 100%;
        gap: var(--gap);
        grid-template-columns: minmax(0, 1fr);
        grid-template-rows: auto minmax(0, 1fr) auto auto;
        text-align: center;
        h2 {
            font-size: clamp(16px, 1.6vw, 23px);
        }
        .orchard {
            background:
                linear-gradient(#d6f3ff73, #fbffcb55),
                url('@/assets/learning/hills.webp') center/cover;
            padding: 5%;
            width: 100%;
            border-radius: var(--curve);
        }
        .links {
            min-width: 0;
            display: flex;
            gap: 5px;
            button {
                min-width: 0;
                flex: 1;
                white-space: nowrap;
                padding: 2px;
                font-size: clamp(13px, 1.25vw, 17px);
            }
        }
        p {
            font-size: 14px;
            line-height: 1.45;
            margin: 0;
        }
        @media (min-width: 761px) and (min-height: 640px) {
            grid-template-rows: auto min(38vh, 305px) auto auto;
            align-content: center;
        }
        @media (max-width: 760px) and (min-height: 521px), (max-width: 480px) {
            height: clamp(118px, 21vh, 175px);
            grid-template: auto auto 1fr / minmax(0, 1.2fr) minmax(0, 1fr);
            .orchard {
                grid-column: 1;
                grid-row: 1/-1;
            }
            h2,
            .links,
            p {
                grid-column: 2;
            }
            h2 {
                font-size: 14px;
                line-height: 1.05;
            }
            p {
                font-size: 12px;
            }
            .links {
                display: grid;
                grid-template-columns: 1fr 1fr;
                button {
                    min-height: 29px;
                }
                button:last-child {
                    grid-column: span 2;
                }
            }
            @media (max-height: 695px) {
                p {
                    display: none;
                }
            }
        }
        @media (max-height: 520px) and (min-width: 481px) {
            p {
                display: none;
            }
            h2 {
                font-size: 14px;
            }
            .links button {
                padding-inline: 0;
                font-size: 12px;
            }
        }
    }
</style>
