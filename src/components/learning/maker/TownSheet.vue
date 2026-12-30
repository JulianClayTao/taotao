<template>
    <!-- 地铁和铁路沿用操作台的站点坐标，纸上只保留线条、站号和通行时间 -->
    <div v-if="route" class="ticket">
        <svg
            viewBox="0 0 480 260"
            role="img"
            :aria-label="kind === 'rail' ? '四站分岔图' : '地铁用时图'"
        >
            <path
                v-for="(line, i) in route.links"
                :key="i"
                :d="line.line"
                fill="none"
                stroke="#3e595e"
                stroke-width="4"
            />
            <g v-for="(line, i) in route.links" :key="'cost' + i">
                <g v-if="line.middle" :transform="'translate(' + line.middle + ')'">
                    <circle r="20" fill="white" />
                    <text y="10">{{ line.cost }}</text>
                </g>
            </g>
            <g
                v-for="(point, i) in route.points"
                :key="'point' + i"
                :transform="'translate(' + point + ')'"
            >
                <circle r="26" fill="white" stroke="#214b52" stroke-width="3" />
                <template v-if="kind === 'metro'">
                    <circle
                        v-if="data.via === i"
                        r="31"
                        fill="none"
                        stroke="#214b52"
                        stroke-width="3"
                    />
                    <text y="10">{{ i + 1 }}</text>
                </template>
                <text v-else-if="i >= 3" y="10">{{ i - 2 }}</text>
            </g>
        </svg>
        <div class="notes" v-if="kind === 'metro'">
            <b>圆圈是站，线上是分钟</b>
            <span v-if="data.via">双圈的 {{ data.via + 1 }} 站要经过</span>
            <span>路线一</span><span>路线二</span>
        </div>
        <div class="notes" v-else>
            <b>画出三个岔口的箭头</b>
            <span>总岔　　上岔　　下岔</span>
            <span>第一次到站</span><span>第二次到站</span>
        </div>
    </div>

    <!-- 每一列对应一帧、一次放行或一个上车站 -->
    <div v-else-if="rows.length" class="ledger">
        <b>{{ legend }}</b>
        <table>
            <tbody>
                <tr v-for="row in rows" :key="row.title">
                    <th scope="row">{{ row.title }}</th>
                    <td v-for="(cell, i) in row.cells" :key="i">{{ cell }}</td>
                </tr>
            </tbody>
        </table>
    </div>

    <!-- 等距方格可以描光路，也可逐点记录轮缘轨迹和前后景的偏移 -->
    <div v-else class="ruler">
        <b>{{ legend }}</b>
        <svg viewBox="0 0 720 200" role="img" aria-label="36 列、10 行的方格纸">
            <g stroke="#a4b7b9" fill="none">
                <path v-for="n in 37" :key="n" :d="'M' + (n - 1) * 20 + ' 0v200'" />
                <path v-for="n in 11" :key="'h' + n" :d="'M0 ' + (n - 1) * 20 + 'h720'" />
            </g>
            <circle v-if="kind === 'pinhole'" cx="360" cy="100" r="5" fill="#15353a" />
        </svg>
    </div>
</template>

<script setup>
    import { computed } from 'vue';

    import { beam } from '@/utils/learning/maker/optics';
    import { forks, tracks, metroMap } from '@/utils/learning/maker/transit';

    const props = defineProps({ kind: String, sketch: Object });
    const { kind } = props;
    const { data, values, free } = props.sketch;

    const route = computed(() => {
        if (kind === 'metro') return metroMap(data);
        if (kind === 'rail') return { points: forks, links: tracks.map((line) => ({ line })) };
        return null;
    });
    const legend = computed(() => {
        switch (kind) {
            case 'pinhole':
                return '黑点是小孔。花画在左，幕画在右。高度不够时，一个小格算两格。';
            case 'bend':
                return data.level
                    ? '先猜再查 · 角度从竖线算起，落点从竖线向右数。表中是模型的近似读数。'
                    : '分左右两边，画一画空杯和加水后看到的吸管。';
            case 'gel':
                return '给开着的灯涂上颜色。红绿是黄，红蓝是品红，绿蓝是青，三灯齐开是白。';
            case 'vista':
                return '树和山先对齐。各自向左移的格数 = 12 × 横移格数 ÷ 距离。山距为 6。';
            case 'reel':
                return free
                    ? '自由分镜 · 圈是现在的脚印，把新脚印画成三角。'
                    : '分镜表 · 圈是现在的脚印。碰星、跨栏，相邻高度最多差 ' + data.step + '。';
            case 'spokes':
                return '沿横线画轮心的位置，用另一种颜色描出轮边红点的轨迹。';
            case 'cross':
                return '双是蓝橙各来一辆。先来车再放一辆，记下每拍末还在等的车数。';
            case 'bus':
                return '共 ' + data.cap + ' 个座位。箭头从上车站指向下车站。先下车，再上车。';
        }
    });
    const rows = computed(() => {
        const row = (title, cells) => ({ title, cells });
        const blank = (title) =>
            row(
                title,
                values.map(() => '')
            );
        const order = values.map((_, i) => i + 1);
        switch (kind) {
            case 'reel': {
                const timeline = [row('第几帧', order)];
                for (const h of [3, 2, 1, 0]) {
                    const cells = values.map((v, i) => {
                        let mark = '';
                        if (!free && data.stars[i] === h) mark = '★';
                        if (!free && data.fence.includes(i) && h < 2) mark = '栏';
                        return mark + (h === v ? '○' : '');
                    });
                    timeline.push(row('高度 ' + h, cells));
                }
                return timeline;
            }
            case 'cross':
                return [
                    row('来车', [...data.flow]),
                    row(
                        '放行',
                        values.map((v) => (v ? '蓝' : '橙'))
                    ),
                    blank('再试'),
                    blank('蓝队剩'),
                    blank('橙队剩')
                ];
            case 'bus':
                return [
                    row(
                        '站号',
                        data.to.map((to, i) => order[i] + '→' + (to + 1))
                    ),
                    row('候车', data.waiting),
                    row('上车', values),
                    blank('再试'),
                    blank('空座')
                ];
            case 'gel':
                return [
                    row('记录', ['红', '绿', '蓝', '光色']),
                    ...[1, 2, 3].map((i) => row('第 ' + i + ' 幕', ['○', '○', '○', '']))
                ];
            case 'bend': {
                if (!data.level) return [];
                const trials = data.samples;
                const rays = trials.map(beam);
                return [
                    row(
                        '材料',
                        trials.map((v) => (v[2] ? '玻璃' : '水'))
                    ),
                    row(
                        '深度',
                        trials.map((v) => v[1] + ' 格')
                    ),
                    row(
                        '入射角',
                        rays.map((ray) => ray.degrees + '°')
                    ),
                    row(
                        '折射角',
                        rays.map((ray) => ray.angle + '°')
                    ),
                    row(
                        '落点',
                        rays.map((ray) => ray.offset.toFixed(1) + ' 格')
                    )
                ];
            }
            default:
                return [];
        }
    });
</script>
<style scoped lang="scss">
    .ticket,
    .ledger,
    .ruler {
        font-size: 0.94em;
        svg {
            display: block;
            width: 100%;
            height: auto;
            max-height: 46mm;
        }
    }
    .ticket {
        display: grid;
        grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
        gap: 4%;
        align-items: center;
        svg {
            text-anchor: middle;
            fill: #173639;
            font-size: 29px;
            font-weight: bold;
        }
        .notes {
            display: grid;
            gap: 6px;
            span {
                padding-bottom: 9px;
                border-bottom: 1px solid #6b888d;
            }
        }
        @media screen and (max-width: 520px) {
            grid-template-columns: 1fr;
            gap: 5px;
        }
    }
    .ledger {
        table {
            margin-top: 4px;
            table-layout: fixed;
            width: 100%;
            border-collapse: collapse;
            text-align: center;
            td,
            th {
                border: 1px solid #6b888d;
                height: 9mm;
            }
            th {
                width: 16%;
            }
            @media screen and (max-width: 520px) {
                font-size: 11px;
            }
        }
    }
    .ruler svg {
        margin-top: 6px;
        overflow: visible;
    }
</style>
