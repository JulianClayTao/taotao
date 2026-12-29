<template>
    <!-- 收藏缩略图沿用课内图形，图鉴中不创建 WebGL 场景 -->
    <div class="token" aria-hidden="true">
        <DinoFigure v-if="card.kind === 'dino'" :animal="card.item" />
        <SeaCreature v-else-if="card.kind === 'sea'" :animal="card.item" />
        <PlanetDisc v-else-if="card.kind === 'planet'" :planet="card.item" />
        <TravelCard v-else-if="card.kind === 'place'" :place="card.item" />
        <span v-else-if="card.kind === 'animal'">{{ card.item.icon }}</span>
        <BodyInstrument
            v-else-if="card.kind === 'experiment'"
            :lab="card.item"
            :amount="7"
            :current="72"
            decorative
        />
        <OrganArt v-else-if="card.kind === 'organ'" :id="card.item.id" />
        <svg v-else-if="card.kind === 'moon'" viewBox="-60 -60 120 120">
            <circle r="50" fill="#302852" />
            <path
                v-if="card.item"
                :d="phasePath(card.item)"
                :transform="card.item > 4 ? 'scale(-1 1)' : undefined"
                fill="#ffcd65"
            />
        </svg>

        <svg v-else viewBox="0 0 160 110" stroke-width="8" stroke-linejoin="round" fill="none">
            <path d="M0 96H160" stroke="#52bcb9" />
            <g v-if="card.kind === 'bridge'">
                <path d="M25 96V56H134V96M14 56H146" stroke="#ad533c" />
                <path v-if="card.item > 0" d="M24 54L52 18L80 54L108 18L136 54" stroke="#fa9832" />
                <path v-if="card.item > 1" d="M80 55V96" stroke="#727386" />
            </g>
            <g v-else-if="card.kind === 'lift'">
                <path d="M42 96V15H126" stroke="#e18a25" />
                <circle cx="90" cy="32" r="12" fill="#ffb62d" stroke="#365475" />
                <path d="M78 32V65M102 32V54" stroke="#365475" stroke-width="4" />
                <rect x="57" y="56" width="39" height="32" fill="#de8950" />
                <path d="M60 58L94 86M60 86L94 60" stroke="#ffcd74" stroke-width="5" />
            </g>
            <path
                v-else
                :d="'M14 89H143V' + (55 - 19 * card.item) + 'Z'"
                stroke="#c36126"
                fill="#ffcc52"
            />
        </svg>
    </div>
</template>

<script setup>
    import OrganArt from './OrganArt.vue';
    import DinoFigure from './DinoFigure.vue';
    import PlanetDisc from './PlanetDisc.vue';
    import TravelCard from './TravelCard.vue';
    import SeaCreature from './SeaCreature.vue';
    import BodyInstrument from './BodyInstrument.vue';

    import { phasePath } from '@/utils/learning/explore/orbits';

    defineProps({ card: Object });
</script>

<style scoped lang="scss">
    .token {
        display: grid;
        place-items: center;
        height: 100%;
        width: 100%;
        min-height: 0;
        container-type: size;
        svg,
        svg.postcard {
            height: 100%;
            width: 100%;
            max-height: none;
            margin: 0;
            float: none;
            display: block;
        }
        span {
            font-size: min(69cqh, 71cqw);
            line-height: 1;
        }
    }
</style>
