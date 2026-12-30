<template>
    <!-- 画面只显示本次操作。回放在本地移动帧指针，不会再次执行任务或写入星星 -->
    <div
        class="bench expedition"
        :class="[
            kind,
            {
                space,
                mechanical,
                art,
                nature,
                water,
                construction,
                cinema,
                town,
                clues
            }
        ]"
    >
        <div class="strip" v-if="frames.length">
            <button aria-label="上一步回放" :disabled="!cursor" @click="playAction.seek(cursor - 1)"
                >‹</button
            >
            <button
                :disabled="frames.length < 2"
                :aria-label="playing ? '暂停回放' : '播放回放'"
                @click="playAction.toggle"
                >{{ playing ? 'Ⅱ' : '▶' }}</button
            >
            <span :class="{ wrong: frame.error }">{{ frame.text }}</span>
            <button
                aria-label="下一步回放"
                :disabled="cursor === frames.length - 1"
                @click="playAction.seek(cursor + 1)"
                >›</button
            >
        </div>
        <div v-else-if="state.show" class="strip">
            <span v-if="state.before">上次 {{ state.before.label }}</span>
            <span>{{ state.last.setup }} · {{ state.last.label }}</span>
        </div>
        <div v-else class="strip"
            ><span>{{ guide }}</span></div
        >

        <!-- 地图、操作装置和上一次的读数 -->
        <div class="stage">
            <component
                ref="scene"
                :is="tool.scene"
                :data="state.blueprint?.clues || data"
                :kind="kind"
                :state="state"
                :frame="frame"
                :cursor="cursor"
                @act="emit('act', $event)"
            />
        </div>
        <div class="result" v-if="frames.length && state.free">
            <span v-if="state.before">上次 {{ state.before.label }}</span
            ><span>本次 {{ state.last.label }}</span>
        </div>

        <!-- 编排区，点任一旧指令删除，撤回可恢复 -->
        <div v-if="sequence" class="sequence">
            <span v-if="!values.length">点下面的按钮排指令</span>
            <button
                v-for="(v, i) in values"
                :key="i"
                :data-action="-i - 1"
                :disabled="state.won"
                :aria-label="'删除第' + (i + 1) + '步' + sequence[v]"
                :class="{ here: step === i + 1, wrong: frame?.error && step === i + 1 }"
                @click="emit('act', -i - 1)"
                >{{ sequence[v] }}</button
            >
        </div>

        <div class="tools">
            <button
                v-for="item in controls"
                :key="item.id"
                :data-action="item.id"
                :disabled="state.won || item.disabled"
                @click="emit('act', item.id)"
                >{{ item.label }}</button
            >
            <button
                v-if="!state.peek"
                class="sunny"
                data-action="run"
                :disabled="state.won"
                @click="emit('act', 'run')"
                >{{ runLabel }}</button
            >
            <button v-if="kind === 'reel'" :disabled="!scene" @click="scene?.save()"
                >保存动画</button
            >
        </div>
    </div>
</template>

<script setup>
    import { ref, watch, computed, onBeforeUnmount, defineAsyncComponent } from 'vue';

    import SeaLab from './SeaLab.vue';
    import SkyLab from './SkyLab.vue';
    import RouteLab from './RouteLab.vue';
    import SignalLab from './SignalLab.vue';

    import { siteTasks } from '@/config/maker/siteTasks';
    import { townTasks } from '@/config/maker/townTasks';
    import { townControls } from '@/utils/learning/maker/town';
    import { fieldGoal } from '@/utils/learning/maker/field';
    import { gateKeys, directions } from '@/utils/learning/maker/mission';
    import { siteControls } from '@/utils/learning/maker/worksite';

    const props = defineProps({ kind: String, data: Object, state: Object });
    const MotionLab = defineAsyncComponent(() => import('./MotionLab.vue'));
    const TrackLab = defineAsyncComponent(() => import('./TrackLab.vue'));
    const PatternLab = defineAsyncComponent(() => import('./PatternLab.vue'));
    const PrintLab = defineAsyncComponent(() => import('./PrintLab.vue'));
    const BlockLab = defineAsyncComponent(() => import('./BlockLab.vue'));
    const WildLab = defineAsyncComponent(() => import('./WildLab.vue'));
    const TravelLab = defineAsyncComponent(() => import('./TravelLab.vue'));
    const ClueLab = defineAsyncComponent(() => import('./ClueLab.vue'));
    const LogicLab = defineAsyncComponent(() => import('./LogicLab.vue'));
    const StreamLab = defineAsyncComponent(() => import('./StreamLab.vue'));
    const BucketLab = defineAsyncComponent(() => import('./BucketLab.vue'));
    const DewLab = defineAsyncComponent(() => import('./DewLab.vue'));
    const BuildLab = defineAsyncComponent(() => import('./BuildLab.vue'));
    const ShadeLab = defineAsyncComponent(() => import('./ShadeLab.vue'));
    const BoxLab = defineAsyncComponent(() => import('./BoxLab.vue'));
    const LensLab = defineAsyncComponent(() => import('./LensLab.vue'));
    const ColorLab = defineAsyncComponent(() => import('./ColorLab.vue'));
    const ReelLab = defineAsyncComponent(() => import('./ReelLab.vue'));
    const RollLab = defineAsyncComponent(() => import('./RollLab.vue'));
    const RailLab = defineAsyncComponent(() => import('./RailLab.vue'));
    const CityLab = defineAsyncComponent(() => import('./CityLab.vue'));
    const MetroLab = defineAsyncComponent(() => import('./MetroLab.vue'));
    const { kind, data } = props;
    const mechanical = ['cam', 'belt', 'slider', 'marble', 'crane'].includes(kind);
    const art = ['rosette', 'tiles', 'blocks', 'press', 'fax'].includes(kind);
    const space = ['stars', 'eclipse', 'rover', 'solar', 'chute'].includes(kind);
    const tool = {
        pinhole: { scene: LensLab, guide: '改变花和幕布到小孔的距离', run: '拍照' },
        bend: { scene: LensLab, guide: '瞄准星心 · 读数要相同，角度从竖线算', run: '照一照' },
        gel: { scene: ColorLab, guide: '点红、绿、蓝，配出上方样本色', run: '亮灯' },
        vista: { scene: ColorLab, guide: '树和山原本对齐，看它们相差几格', run: '移镜头' },
        reel: { scene: ReelLab, guide: '每列点一格 · 碰星星，跳过木栏', run: '放映' },
        spokes: { scene: RollLab, guide: '让轮心停在旗杆处 · 红点从地面出发', run: '滚一滚' },
        rail: { scene: RailLab, guide: '点三个圆箭头，选择向上或向下', run: '发车' },
        cross: { scene: CityLab, guide: '双是两队各来一辆 · 点下排安排放行', run: '放行' },
        bus: { scene: CityLab, guide: '点站牌选人数 · 先下车，再上车', run: '开车' },
        metro: { scene: MetroLab, guide: '从 1 出发 · 线上是分钟，点旧站退回', run: '出发' },
        jet: { scene: StreamLab, guide: '调整出水孔高度，让水落进金桶', run: '放水' },
        vessel: { scene: StreamLab, guide: '点相邻杯之间的阀门 · 绿色开，红色关', run: '通水' },
        noria: { scene: BucketLab, guide: '点轮边装斗 · 从顶部开始顺时针转', run: '转一圈' },
        dew: {
            scene: DewLab,
            keys: directions,
            guide: '点箭头排方向 · 遇到石头或边缘才停',
            run: '倾斜'
        },
        garden: { scene: BucketLab, guide: '点一天补 2 格 · 先收雨和补水，再浇花', run: '浇花' },
        mason: { scene: BuildLab, guide: '点砖排向右移 · 三次回原位', run: '查砖缝' },
        brace: { scene: BuildLab, guide: '点框格加斜撑 · 留出蓝窗', run: '推一推' },
        awning: { scene: ShadeLab, guide: '改变棚长和高度 · 看窗上的阴影', run: '换太阳' },
        cube: { scene: BoxLab, run: '折起来' },
        skyline: { scene: ShadeLab, guide: '点两栋楼互换 · 高楼会遮住矮楼', run: '看街景' },
        meadow: { scene: WildLab, guide: '点翅膀圈起来 · 再点取消', run: '数一数' },
        prints: { scene: WildLab, guide: '按编号读脚印，点问号切换图案', run: '追踪' },
        beak: { scene: WildLab, guide: '点小鸟切换鸟喙，试试哪种合适', run: '开饭' },
        leap: { scene: TravelLab, guide: '从左向右跳 · 水也占一格', run: '看路线' },
        flock: { scene: TravelLab, guide: '点小岛停靠 · 先飞再补，不能超满格', run: '起飞' },
        weigh: { scene: ClueLab, guide: '点果子换位置 · 左盘 → 右盘 → 盘外', run: '称一称' },
        ink: { scene: ClueLab, guide: '点笔试色 · 找出和左边色带一样的笔', run: '看分离' },
        stencil: { scene: LogicLab, guide: '点 A 或 B 转动 · 两片开孔才透光', run: '照一照' },
        locate: { scene: LogicLab, guide: '点格子寻宝 · 横竖走最短路，不能斜走', run: '探测' },
        shelf: { scene: LogicLab, guide: '点两件藏品互换 · 从左往右看', run: '核对' },
        cam: { scene: MotionLab, guide: '看右边的兔子 · 换偏心距离和起点', run: '跳一跳' },
        belt: { scene: MotionLab, guide: '左轮顺时针转一圈，观察右轮的红点', run: '转一圈' },
        slider: { scene: MotionLab, guide: '选红点半径和转角，从最右端出发', run: '推一推' },
        marble: { scene: TrackLab, guide: '从上往下，点每层箭头改方向', run: '放球' },
        crane: { scene: TrackLab, guide: '点站台抓顶箱，再点站台放下', run: '验货' },
        rosette: { scene: PatternLab, guide: '对比花瓣数量、形状和中间的空隙', run: '对一对' },
        tiles: { scene: PatternLab, guide: '点方砖转 90°，让金点朝向和样本一样', run: '拼好啦' },
        blocks: { scene: BlockLab, guide: '点底座加一层 · 三层后清空', run: '看剪影' },
        press: { scene: PrintLab, guide: '点版选中，再点收起 · 箭头移动', run: '套印' },
        fax: { scene: PatternLab, guide: '每行先空后涂，数字是连续格数', run: '收信' },
        rover: {
            scene: RouteLab,
            keys: directions,
            guide: '箭头走一格 · 最多 ' + data.limit + ' 步',
            run: '出发'
        },
        eclipse: { scene: SkyLab, guide: '纸上模拟 · 不要直视太阳', run: '观察' },
        solar: { scene: SkyLab, guide: '点亮太阳板，下方数字是每块能充的格数', run: '过夜' },
        chute: { scene: SkyLab, guide: '蓝伞不变 · 调整橙伞，比到达先后', run: '放飞' },
        stars: { scene: SignalLab, guide: '从金色点开始 · 点最后一颗退一步', run: '连线检查' },
        canal: {
            scene: SeaLab,
            keys: gateKeys,
            guide: '水面一样高才能过门 · 过后自动关门',
            run: '开航'
        },
        echo: { scene: SeaLab, guide: '先点探测，往返每拍走一格，再标水深', run: '核对' },
        beacon: { scene: SignalLab, guide: '亮和暗都占一格，点下面的格子换灯号', run: '发信' },
        cargo: { scene: SeaLab, guide: '金箱固定 · 每箱得分等于离中心的格数', run: '试航' },
        drift: { scene: RouteLab, guide: '一段走一列 · 点小舵切换方向', run: '启航' }
    }[kind];
    const cinema = [LensLab, ColorLab, ReelLab].includes(tool.scene);
    const town = !!townTasks[kind] && !cinema;
    const water = [StreamLab, BucketLab, DewLab].includes(tool.scene);
    const construction = [BuildLab, ShadeLab, BoxLab].includes(tool.scene);
    const nature = tool.scene === WildLab || tool.scene === TravelLab;
    const clues = tool.scene === ClueLab || tool.scene === LogicLab;
    const slowReplay =
        (townTasks[kind] && !['reel', 'spokes', 'vista', 'rail'].includes(kind)) ||
        kind === 'vessel' ||
        kind === 'awning' ||
        kind === 'skyline' ||
        clues ||
        tool.scene === TravelLab ||
        ['solar', 'press'].includes(kind);
    const sequence = tool.keys;
    const scene = ref(null);
    // 收起操作台再展开时，直接回到本轮最后一帧。
    const cursor = ref(props.state.show ? (props.state.last.frames?.length || 1) - 1 : 0);
    const playing = ref(false);
    let timer;
    const emit = defineEmits(['act']);
    const values = computed(() => props.state.values);
    const frames = computed(() => (props.state.show ? props.state.last.frames || [] : []));
    const frame = computed(() => frames.value[cursor.value]);
    const step = computed(() => frame.value?.step ?? cursor.value);
    const runLabel = computed(() => {
        if (props.state.puzzle || props.state.blueprint) return '核对';
        if (props.state.free && art) return '看发现';
        return tool.run;
    });
    const guide = computed(() => {
        if (props.state.free && kind === 'reel') return '每列选一个高度，放映后保存自己的动画';
        if (props.state.free && kind === 'gel') return '任意开关三色灯，看看能调出几种颜色';
        if (props.state.blueprint)
            return kind === 'blocks'
                ? '照两张剪影搭楼，摆法可以不同'
                : '只看左边的数字，猜猜画的是什么';
        if (kind === 'meadow' && props.state.free) return fieldGoal(kind, data) + ' · 点一下做标记';
        if (props.state.free && kind === 'fax') return '点格子画画，左侧会自动写出密码';
        if (props.state.free && kind === 'blocks') return '搭好小楼，让伙伴只看剪影再搭一座';
        if (kind === 'crane' && props.state.hand)
            return '已抓取 ' + props.state.hand + ' 箱，点站台放下';
        if (kind === 'cube')
            return (
                '已选 ' +
                values.value.filter(Boolean).length +
                '/6 格 · ' +
                (props.state.free ? '随心画展开图' : '深色固定，点空格添面')
            );
        if (kind === 'dew') return tool.guide + ' · ' + data.limit + ' 步';
        if (props.state.free && kind === 'tiles') return '转动方砖，看你能围出几个圆环';
        if (props.state.free && art) return '自由创作 · ' + tool.guide;
        if (props.state.puzzle)
            return props.state.peek ? '交给下一位，看完点“盖住”' : '照记忆复原刚才的图案';
        if (props.state.free && ['stars', 'beacon'].includes(kind))
            return '自由创作 · 也能出题考考家人';
        return tool.guide;
    });
    const controls = computed(() => {
        if (townTasks[kind]) return townControls(kind, data, props.state);
        if (siteTasks[kind] && !sequence) return siteControls(kind, data, props.state) || [];
        if (props.state.free && ['stars', 'beacon'].includes(kind)) {
            if (!props.state.puzzle) return [{ label: '我出题', id: 'set' }];
            return [
                { label: props.state.peek ? '盖住' : '再看一眼', id: 'peek' },
                { label: '换人出题', id: 'edit' }
            ];
        }
        if (kind === 'leap')
            return [1, 2, 3].map((id) => ({
                id,
                label: '跳 ' + id + ' 格',
                disabled: values.value.at(-1) + id >= data.pond.length
            }));
        if (kind === 'weigh') {
            const options = [{ id: 'clear', label: '清盘' }];
            if (props.state.free) options.push({ id: 'deal', label: '换一题' });
            return options;
        }
        if (kind === 'meadow' && props.state.free) return [{ id: 'shuffle', label: '换片花丛' }];
        const [a, b, c] = values.value;
        if (kind === 'cam')
            return [
                { id: 0, label: '偏心 ' + a + ' 格' },
                { id: 1, label: b ? '从高处' : '从低处' }
            ];
        if (kind === 'belt')
            return [
                { id: 0, label: '左轮 ' + a },
                { id: 1, label: '右轮 ' + b },
                { id: 2, label: c ? '交叉' : '平行' }
            ];
        if (kind === 'slider')
            return [
                { id: 0, label: '半径 ' + a },
                { id: -1, label: '−90°' },
                { id: 1, label: '+90°' }
            ];
        if (kind === 'rosette')
            return [
                { id: 0, label: a + ' 片' },
                { id: 1, label: '换花瓣' },
                { id: 2, label: c ? '远' : '近' }
            ];
        if (kind === 'press')
            return [
                { id: 'left', label: '← 左移' },
                { id: 'right', label: '右移 →' }
            ];
        if (props.state.free && ['blocks', 'fax'].includes(kind)) {
            const task = props.state.blueprint
                ? { id: 'edit', label: '换人出题' }
                : { id: 'set', label: '我出题' };
            return [{ id: 'clear', label: '清空' }, task];
        }
        if (props.state.free && kind === 'tiles') return [{ id: 'clear', label: '清空' }];
        if (sequence)
            return sequence.map((label, id) => ({
                label,
                id,
                disabled: values.value.length >= (data.limit || 12)
            }));
        if (kind === 'eclipse')
            return [
                { label: '← 左移', id: -1, disabled: a === -4 },
                { label: b ? '换小圆' : '换大圆', id: 0 },
                { label: '右移 →', id: 1, disabled: a === 4 }
            ];
        if (kind === 'chute')
            return [
                { label: '伞面 ' + a, id: 0 },
                { label: '载荷 ' + b, id: 1 }
            ];
        if (kind === 'echo') {
            const tools = [{ label: '探测', id: 'ping' }];
            if (props.state.free) tools.push({ label: '换测点', id: 'site' });
            return tools;
        }
        return [];
    });

    watch(frames, (list) => {
        playAction.seek(0);
        if (list.length < 2) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches)
            cursor.value = list.length - 1;
        else playAction.toggle();
    });

    onBeforeUnmount(() => playAction.pause());

    const playAction = {
        pause() {
            clearTimeout(timer);
            playing.value = false;
        },

        seek(i) {
            playAction.pause();
            cursor.value = i;
        },

        toggle() {
            if (playing.value) return playAction.pause();
            if (frames.value.length < 2) return;
            if (cursor.value >= frames.value.length - 1) cursor.value = 0;
            playing.value = true;
            playAction.schedule();
        },

        schedule() {
            let delay = slowReplay ? 950 : 560;
            if (kind === 'reel') delay = 320;
            if (kind === 'spokes') delay = 185;
            timer = setTimeout(() => {
                cursor.value++;
                if (cursor.value >= frames.value.length - 1) playAction.pause();
                else playAction.schedule();
            }, delay);
        }
    };
</script>

<style scoped lang="scss">
    .expedition {
        --main: #184260;
        --glass: #ffffffb5;
        display: flex;
        flex-direction: column;
        width: 100%;
        height: 100%;
        min-height: 0;
        color: var(--main);
        font-size: clamp(13px, 3.4cqw, 18px);
        font-weight: 700;
        background: linear-gradient(#a9e4ff, #fff7dc);
        &.cinema {
            --main: #49386d;
            background: linear-gradient(#d4ddff, #fae4ff 80%, #ffecd4);
            &.gel {
                background: linear-gradient(#e4d8ff, #afcafa);
            }
            &.vista,
            &.reel {
                background: linear-gradient(#abe5fc, #fff5cf 78%, #c8e8ac);
            }
        }
        &.town {
            --main: #18465c;
            background: linear-gradient(#b8eaff, #ffefb8 80%, #b2dfad);
            &.rail,
            &.metro {
                background: linear-gradient(#c4f2e5, #f6f2c6);
            }
            &.cross {
                background: linear-gradient(#c5e4fc, #f1faff);
            }
        }
        &.water {
            --main: #164968;
            background: linear-gradient(#afe4fa, #e6fbf7 66%, #a2e5df);
            &.dew {
                background: radial-gradient(ellipse at top, #dff6a9, #8ad5ac 90%);
                --main: #164f43;
            }
            &.garden {
                background: linear-gradient(#bceaf8, #fff5c9 66%, #bddf96);
            }
        }
        &.construction {
            --main: #64412b;
            background: linear-gradient(155deg, #ffe3b7, #fff0d8 55%, #ffcd97);
            &.cube,
            &.brace {
                --main: #25476b;
                background: linear-gradient(140deg, #cceafa, #e7ebff);
            }
            &.awning,
            &.skyline {
                background: linear-gradient(#98def4, #fff1c4 75%, #b0dca1);
            }
        }
        &.nature {
            --main: #184e45;
            background: linear-gradient(165deg, #bdece3, #e1f4bf);
            &.meadow {
                background: radial-gradient(ellipse at 60% 40%, #e5f68e, #91ce84 88%);
            }
            &.prints {
                background: linear-gradient(#ffefd2, #f1d49e);
            }
            &.flock,
            &.leap {
                background: linear-gradient(#96deff, #fff6cd 65%, #7cdaca 66%, #52bac9);
            }
        }
        &.clues {
            --main: #323f75;
            background: linear-gradient(155deg, #dce7ff, #f1e5ff 65%, #d1dcfb);
            &.stencil {
                background: linear-gradient(#33456e, #192b50);
                --main: #fff3ca;
                --glass: #111f4399;
            }
        }
        &.mechanical {
            --main: #553526;
            --glass: #fff9dfdb;
            background:
                radial-gradient(circle, #fff8e5 1.5px, transparent 2px) 0 0 / 22px 22px,
                linear-gradient(165deg, #ffe2ac, #f4b887);
        }
        &.art {
            --main: #41346c;
            --glass: #fffdf6d6;
            background: linear-gradient(155deg, #e7ddff, #d5eaff 62%, #b4d8e9);
        }
        &.marble,
        &.crane {
            background: linear-gradient(#b9ebf3, #fff2ca);
        }
        &.space {
            --main: #fff8df;
            --glass: #151d4394;
            background:
                radial-gradient(circle, #d6e3ff5c 1px, transparent 1.5px) 0 0/43px 43px,
                radial-gradient(circle at 90% 16%, #654f98, transparent 53%),
                linear-gradient(145deg, #142750, #34467b);
        }
        &.rover {
            background: linear-gradient(#543b66, #c66850 68%, #88403b);
        }
        &.chute {
            --main: #184260;
            --glass: #ffffffad;
            background: linear-gradient(#8cd9fc, #fff5d2);
        }
        &.beacon {
            --main: #fff9db;
            --glass: #11244dbd;
            background: linear-gradient(#323f78, #975f88 72%, #265794);
        }
        &.echo {
            --main: #fff;
            --glass: #0e406cbb;
            background: linear-gradient(#258fbd, #103660);
        }
        .stage {
            flex: 1;
            min-height: 0;
            container-type: size;
            display: grid;
            grid-template: minmax(0, 1fr) / minmax(0, 1fr);
            place-items: center;
            // 图形仅作演示，操作统一由按钮接收。防止超出画布的路径遮住相邻按钮。
            :deep(svg) {
                pointer-events: none;
            }
            :deep(svg:not([width])) {
                display: block;
                width: 100%;
                height: 100%;
                overflow: visible;
            }
        }
        .strip,
        .sequence,
        .tools,
        .result {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: clamp(4px, 1.4cqw, 10px);
            padding: 6px;
            text-align: center;
            background: var(--glass);
            line-height: 1.25;
            flex-shrink: 0;
            font-variant-numeric: tabular-nums;
        }
        .strip {
            min-height: 39px;
            span {
                flex: 1;
            }
            .wrong {
                color: #9d351e;
                background: #ffead5;
                border-radius: 6px;
            }
            button {
                padding: 1px 4px;
                width: 35px;
                min-height: 31px;
                font-size: 16px;
            }
        }
        .tools {
            background: transparent;
            padding: 7px 3px 10px;
            button {
                padding: 6px clamp(8px, 2cqw, 15px);
                min-height: clamp(35px, 10cqh, 46px);
                min-width: clamp(39px, 11cqw, 63px);
                font-size: clamp(14px, 3.5cqw, 18px);
                white-space: nowrap;
                &:not(.sunny) {
                    background: white;
                    color: #1b4263;
                }
            }
        }
        .sequence {
            gap: 3px;
            flex-wrap: wrap;
            min-height: 42px;
            button {
                min-height: 27px;
                padding: 2px 4px;
                font-size: clamp(12px, 3.2cqw, 17px);
                color: #193457;
                background: #fff;
                opacity: 1;
                min-width: 24px;
                &.here {
                    background: #fbdf81;
                }
                &.wrong {
                    background: #ff9b81;
                }
            }
        }
        &.rover .tools button:not(.sunny) {
            font-size: 20px;
        }
        .result {
            font-size: clamp(12px, 3cqw, 16px);
            padding: 3px;
        }
        :deep(button:enabled:is(:focus-visible, :hover)) {
            outline: 2px solid #f89724;
            outline-offset: 1px;
        }
        @container (max-width:420px) or (max-height:315px) {
            .strip,
            .sequence {
                padding: 3px;
                min-height: 29px;
                font-size: 12px;
            }
            .sequence button {
                min-width: 22px;
                padding: 2px;
                font-size: 12px;
                min-height: 23px;
            }
            .tools {
                padding: 4px 2px;
            }
            .tools button,
            .strip button {
                min-height: 30px;
                padding: 3px 6px;
                font-size: 13px;
            }
            .result {
                padding: 2px;
            }
        }
        @container (max-height:285px) and (min-width:445px) {
            &.press {
                display: grid;
                grid-template: auto minmax(0, 1fr) auto/minmax(0, 1fr) clamp(104px, 24cqw, 155px);
                .strip {
                    grid-column: 1/-1;
                }
                .stage {
                    grid-row: 2/4;
                }
                .tools {
                    grid-column: 2;
                    grid-row: 2;
                    flex-direction: column;
                    gap: 4px;
                    padding: 3px 5px;
                    button {
                        width: 100%;
                    }
                }
                .result {
                    grid-column: 2;
                    grid-row: 3;
                    flex-direction: column;
                    font-size: 12px;
                    gap: 0;
                }
            }
            &.rover,
            &.canal {
                display: grid;
                grid-template: auto minmax(0, 1fr) auto auto/minmax(0, 1fr) minmax(248px, 48%);
                .strip {
                    grid-column: 1/-1;
                    grid-row: 1;
                }
                .stage {
                    grid-row: 2/5;
                    grid-column: 1;
                }
                .sequence {
                    grid-column: 2;
                    grid-row: 2;
                }
                .result {
                    grid-column: 2;
                    grid-row: 3;
                }
                .tools {
                    grid-column: 2;
                    grid-row: 4;
                }
                .tools button {
                    min-width: 32px;
                }
            }
        }
    }
</style>
