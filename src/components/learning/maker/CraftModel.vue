<template>
    <!-- 两种对折，翻面沿折线移动 -->
    <g v-if="kind === 'fold'">
        <path
            :d="mode ? 'M140 26H250V246H140Z' : 'M140 26L360 246H140Z'"
            fill="#ffd883"
            stroke="#bc693b"
            stroke-width="4"
        />
        <path
            v-if="mode"
            :d="'M250 26H' + (360 - p * 220) + 'V246H250Z'"
            fill="#ff9164"
            stroke="#b15641"
            stroke-width="4"
        />
        <path
            v-else
            :d="'M140 26L' + (360 - p * 220) + ' ' + (26 + p * 220) + 'L360 246Z'"
            fill="#ff9164"
            stroke="#b15641"
            stroke-width="4"
        />
        <path
            :d="mode ? 'M250 26V246' : 'M140 26L360 246'"
            stroke="#6b3947"
            stroke-width="4"
            stroke-dasharray="9 9"
        />
        <path
            :transform="mode ? 'translate(250 131)' : 'translate(237 130) rotate(-45)'"
            d="M68 0Q0-72-64 0L-45-4M-64 0L-59-18"
            stroke="#713345"
            stroke-width="6"
            fill="none"
        />
    </g>
    <g v-else-if="kind === 'weave'">
        <rect
            x="87"
            y="11"
            width="326"
            height="258"
            rx="12"
            fill="#fff5d5"
            stroke="#a16442"
            stroke-width="6"
        />
        <rect
            v-for="n in 8"
            :key="n"
            :x="70 + 38 * n"
            y="15"
            width="28"
            height="250"
            fill="#329e99"
            stroke="#16767f"
            stroke-width="2"
        />
        <g v-for="row in 6" :key="row">
            <rect
                x="72"
                :y="row * 38 - 8"
                :width="358 * weaveAction.length(row)"
                height="29"
                rx="4"
                :fill="row % 2 ? '#ffac46' : '#f28068'"
            />
            <template v-for="n in 8" :key="n">
                <rect
                    v-if="(Math.floor((n - 1) / (mode + 1)) + row) % 2"
                    :x="70 + 38 * n"
                    :y="row * 38 - 10"
                    width="28"
                    height="33"
                    fill="#329e99"
                />
            </template>
        </g>
    </g>
    <g v-else-if="kind === 'print'">
        <rect
            x="78"
            y="20"
            width="344"
            height="240"
            rx="8"
            fill="#fffef4"
            stroke="#ecbf88"
            stroke-width="4"
        />
        <g :stroke="mode ? '#37358c' : '#72b986'" :opacity="0.15 + p * 0.85">
            <path d="M135 219Q97 63 361 45Q385 201 135 219Z" fill="none" stroke-width="8" />
            <path
                d="M109 235L348 55M175 186L156 130M172 187L254 193M216 155L208 94M211 158L304 164M268 116L270 76M263 120L342 118"
                stroke-width="6"
                fill="none"
            />
        </g>
        <g :transform="'translate(' + (130 + p * 222) + ' ' + (212 - p * 134) + ') rotate(34)'"
            ><rect
                x="-13"
                y="-84"
                width="26"
                height="79"
                rx="5"
                :fill="mode ? '#47369a' : '#62a57c'" /><path
                d="M-13-8L0 12L13-8"
                fill="#dfac73" /><path d="M-13-25H13M-13-69H13" stroke="#fff1df" stroke-width="6"
        /></g>
    </g>
    <g v-else-if="kind === 'paint'">
        <path
            d="M90 164C30 7 381-27 420 127S225 309 90 164Z"
            fill="#ffc980"
            stroke="#bd7440"
            stroke-width="5"
        />
        <ellipse cx="148" cy="164" rx="31" ry="23" fill="#fff1ef" />
        <circle cx="154" cy="88" r="37" fill="#237ccb" /><circle
            cx="342"
            cy="84"
            r="37"
            :fill="mode ? '#fffaf1' : '#ffdb47'"
        />
        <circle cx="267" cy="163" r="77" :fill="mix" stroke="#fff2d6" stroke-width="4" />
        <g
            :transform="
                'translate(' +
                (266 + Math.cos(p * 15) * 34) +
                ' ' +
                (160 + Math.sin(p * 15) * 34) +
                ') rotate(40)'
            "
        >
            <path d="M0-35V-137" stroke="#8c5138" stroke-width="17" />
            <path d="M-17-20Q-29 2 4 14Q22 0 17-20" :fill="mix" stroke="#643936" stroke-width="3" />
            <rect x="-16" y="-45" width="32" height="26" rx="5" fill="#e5e8dd" />
        </g>
    </g>
    <g v-else>
        <path
            d="M84 85q2-30 30-24q24-42 46 0q39-7 40 24M329 61q14-43 37-17q30-9 35 17"
            fill="white"
        />
        <path
            d="M16 234Q211 204 481 241"
            stroke="#88bccd"
            stroke-width="4"
            stroke-dasharray="9 15"
            fill="none"
        />
        <g
            :transform="'translate(' + (104 + p * 265) + ' ' + (153 - wing * 12) + ')'"
            stroke="#9a5522"
            stroke-width="4"
        >
            <path d="M-40-8L-82-30L-77 9L-34 30Z" fill="#f3813e" />
            <ellipse rx="63" ry="50" fill="#ffc645" />
            <path d="M62-15L88-6L60 2Z" fill="#f9743b" />
            <circle cx="35" cy="-14" r="6" fill="#462f2b" />
            <path
                d="M7 1Q-24-28-74-3Q-54 48 7 14Z"
                fill="#f48b3f"
                :transform="'rotate(' + wing * 58 + ')'"
            />
        </g>
    </g>
</template>

<script setup>
    import { computed } from 'vue';

    const props = defineProps({ kind: String, mode: Number, p: Number });
    const mix = computed(() => {
        const colors = props.mode
            ? ['#237ccb', '#5196dd', '#7fb3e5', '#abbfe8', '#d7e5fc']
            : ['#237ccb', '#1b91a7', '#169870', '#86b647', '#d3cd36'];
        return colors[Math.round(props.p * 4)];
    });
    const wing = computed(() => {
        const frames = props.mode ? 6 : 2;
        return Math.cos((Math.floor(props.p * frames * 2) * Math.PI * 2) / frames);
    });

    const weaveAction = {
        length(row) {
            return Math.min(1, Math.max(0, props.p * 6 - row + 1));
        }
    };
</script>
