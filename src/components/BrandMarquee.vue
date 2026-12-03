<template>
    <!-- 机台铭牌：摇杆徽记与阶梯字形共用卡壳配色 -->
    <svg viewBox="0 0 244 66" aria-hidden="true" focusable="false">
        <defs>
            <path id="brand-t" d="M0 0H22V6H14V24H7V6H0Z" />
            <path
                id="brand-a"
                fill-rule="evenodd"
                d="M0 24V6H3V3H6V0H16V3H19V6H22V24H15V18H7V24ZM7 12H15V7H7Z"
            />
            <path
                id="brand-o"
                fill-rule="evenodd"
                d="M0 4H4V0H18V4H22V20H18V24H4V20H0ZM7 6V18H15V6Z"
            />
        </defs>

        <!-- 切角外壳与摇杆，球头高光按像素落阶 -->
        <path class="shell" d="M10 2H226L242 18V52L231 63H12L2 53V10Z" />
        <path class="edge" d="M4 21V11L12 4H111M225 5L238 18" />
        <path class="lip" d="M3 50L14 59H230L241 49V53L231 63H12L3 54Z" />
        <path class="well" d="M13 9H49L58 18V47L50 55H13L8 50V14Z" />
        <g class="stick">
            <path class="base" d="M15 39L23 33H44L51 39V46L46 50H20L15 46Z" />
            <path class="top" d="M15 39L23 33H43L51 39L46 43H21Z" />
            <g class="lever">
                <path class="shaft" d="M27 24H32L35 37H30Z" />
                <path class="ball" d="M21 14H30V16H33V19H35V24H32V27H23V25H20V22H18V17H21Z" />
                <path class="shine" d="M22 16H28V18H24V21H21V18H22Z" />
            </g>
            <path class="ball" d="M40 35H45V38H40Z" />
        </g>

        <!-- 主字标与工具副标 -->
        <g class="letters" transform="translate(69 11) skewX(-9)">
            <use href="#brand-t" />
            <use href="#brand-a" x="25" />
            <use href="#brand-o" x="50" />
            <use href="#brand-t" x="77" />
            <use href="#brand-a" x="102" />
            <use href="#brand-o" x="127" />
        </g>
        <text class="tools" x="68" y="53">TOOLS</text>
        <path class="trace" d="M144 48H207L214 41H226" />
        <path class="pins" d="M17 60H48" stroke-dasharray="3 2" />
    </svg>
</template>

<style lang="scss" scoped>
    svg {
        display: block;
        width: 100%;
        height: auto;

        .shell {
            fill: var(--ui-raised);
            stroke: var(--ui-line);
            stroke-width: 2;
        }

        .edge,
        .trace {
            fill: none;
            stroke: var(--ui-accent);
            stroke-width: 2;
        }

        .trace {
            opacity: calc(0.5 + var(--panel-light) * 0.5);
            stroke: color-mix(
                in srgb,
                var(--ui-contact) calc(var(--panel-charge) * 100%),
                var(--ui-accent)
            );
            filter: drop-shadow(0 0 calc(var(--panel-light) * 2px) var(--ui-accent));
        }

        @media (prefers-reduced-motion: no-preference) {
            .lever {
                transform-origin: 32px 36px;
                transform: rotate(calc(var(--panel-hover) * 15deg - var(--panel-motion) * 44deg));
                transition: transform 100ms ease-out;
            }
        }

        .lip,
        .base {
            fill: var(--ui-line);
        }

        .well {
            fill: var(--ui-base);
        }

        .top {
            fill: var(--ui-accent);
        }

        .shaft,
        .shine,
        .letters {
            fill: var(--ui-text);
        }

        .letters {
            filter: drop-shadow(0 2px var(--ui-line))
                drop-shadow(0 0 calc(var(--panel-light) * 2px) var(--ui-accent));
        }

        .ball,
        .tools {
            fill: var(--ui-contact);
        }

        .tools {
            font: 900 15px/1 var(--arcade-mono);
            letter-spacing: 4px;
        }

        .pins {
            stroke: var(--ui-contact);
            stroke-width: 2;
        }
    }
</style>
