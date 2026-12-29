<template>
    <!-- 整枚字标保留首页链接，普通激活从徽记向展厅送出脉冲 -->
    <h1 class="signature">
        <RouterLink
            to="/"
            class="brand"
            aria-label="TaoTao 互动展厅首页，点亮当前展区"
            title="点亮当前展区"
            @click="brandAction.ignite"
            @keydown.space.prevent
            @keyup.space.prevent="$event.currentTarget.click()"
        >
            <span :key="burst" class="lockup" :class="{ ignited: burst > 0 }">
                <BrandSeal :struck="burst > 0" />
                <span class="lettering">
                    <strong>Tao<span>Tao</span></strong>
                    <small><i aria-hidden="true"></i>互动展厅</small>
                </span>
            </span>
        </RouterLink>
    </h1>

    <!-- 开场独立于展厅滚动和层叠上下文，重选展区时随字标卸载 -->
    <Teleport to="body">
        <BrandReveal
            v-if="launch"
            :key="burst"
            :origin="launch"
            :kind="kind"
            :hue="hue"
            @complete="brandAction.finish"
        />
    </Teleport>
</template>
<script setup>
    import { ref, shallowRef } from 'vue';

    import BrandSeal from './BrandSeal.vue';
    import BrandReveal from './BrandReveal.vue';

    defineProps({ kind: { type: String, required: true }, hue: { type: String, required: true } });
    const burst = ref(0);
    const launch = shallowRef(null);
    const emit = defineEmits(['ignite']);

    const brandAction = {
        ignite(event) {
            if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
                return;
            burst.value++;
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                brandAction.finish();
                return;
            }
            const box = event.currentTarget.querySelector('.seal').getBoundingClientRect();
            launch.value = {
                x: box.left + box.width / 2,
                y: box.top + box.height / 2,
                width: box.width
            };
        },
        finish() {
            launch.value = null;
            emit('ignite');
        }
    };
</script>
<style scoped lang="scss">
    .signature {
        margin: 0;
        flex: none;
        line-height: 1;
    }
    .brand {
        display: block;
        --hue: var(--brand, #386aea);
        --seal-size: 46px;
        color: var(--wordmark, #172748);
        text-decoration: none;
        border-radius: 5px;
        .lockup {
            display: flex;
            align-items: center;
            gap: 11px;
        }
        .lettering {
            display: grid;
            gap: 3px;
            strong {
                font:
                    italic 900 clamp(26px, 2.25vw, 36px)/0.9 Georgia,
                    serif;
                letter-spacing: -0.07em;
                span {
                    color: var(--hue);
                }
            }
            small {
                display: flex;
                align-items: center;
                gap: 7px;
                color: var(--signature, #586884);
                font:
                    600 10px/1.2 'Microsoft YaHei',
                    sans-serif;
                letter-spacing: 0.24em;
                i {
                    width: 22px;
                    height: 3px;
                    background: linear-gradient(
                        90deg,
                        var(--hue) 51%,
                        transparent 51% 61%,
                        #f1c487 61% 81%,
                        transparent 81% 90%,
                        #c8abec 90%
                    );
                }
            }
        }
        &:hover .seal {
            filter: drop-shadow(0 0 5px color-mix(in srgb, var(--hue) 42%, transparent));
        }
        &:active {
            filter: brightness(1.22);
        }
        @media (prefers-reduced-motion: no-preference) {
            .ignited {
                strong {
                    animation: word-light 620ms ease-out both;
                }
            }
        }
    }
    @keyframes word-light {
        48% {
            filter: brightness(1.25) drop-shadow(0 0 5px var(--hue));
        }
    }
    @media (max-width: 760px) {
        .brand {
            .lockup {
                gap: 7px;
            }
            --seal-size: 34px;
        }
    }
</style>
