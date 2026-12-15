import { ref, computed, onBeforeUnmount } from 'vue';

import { evaluateRun, gardenIssue, initialBoard, traceProgram } from '@/utils/learning/program';

export function useProgramRun(getRows, getBlocks, getLevel, onFinish, initialSpeed = 1) {
    const frameIndex = ref(-1);
    const running = ref(false);
    const preview = ref(false);
    const speed = ref(initialSpeed);
    const message = ref('');
    const won = ref(false);
    let timer;
    const issue = computed(() => (getLevel() < 0 ? gardenIssue(getRows()) : ''));
    const frames = computed(() => traceProgram(getRows(), getBlocks()));
    const frame = computed(() => frames.value[frameIndex.value]);
    const board = computed(() => frame.value?.board ?? initialBoard(getRows()));
    const finished = computed(() => frame.value && frameIndex.value === frames.value.length - 1);
    const visible = computed(() => frames.value.slice(0, frameIndex.value + 1));
    const route = computed(() => [
        getRows().join('').indexOf('S'),
        ...visible.value.map((f) => f.at)
    ]);
    const collected = computed(
        () => new Set(visible.value.filter((f) => f.picked).map((f) => f.at))
    );
    const plan = computed(() => {
        if (!preview.value || frame.value || running.value || !frames.value.length) return null;
        const width = getRows()[0].length;
        const last = frames.value.at(-1);
        // 传送跨越的两点之间断开路径，避免误导为直走。
        const point = (i) => (i % width) + 0.5 + ' ' + (Math.floor(i / width) + 0.5);
        let path = 'M' + point(route.value[0]);
        for (const f of frames.value) {
            if (f.portal !== undefined) path += ' L' + point(f.portal) + ' M' + point(f.at);
            else path += ' L' + point(f.at);
        }
        return {
            path,
            x: (last.at % width) + 0.5,
            y: Math.floor(last.at / width) + 0.5,
            blocked: Boolean(last.error)
        };
    });

    onBeforeUnmount(() => clearTimeout(timer));

    const runAction = {
        pause() {
            clearTimeout(timer);
            running.value = false;
        },

        reset() {
            runAction.pause();
            frameIndex.value = -1;
            won.value = false;
            message.value = '';
        },

        step() {
            if (!frames.value.length || issue.value) return;
            if (finished.value) runAction.reset();
            frameIndex.value++;
            const current = frame.value;
            if (finished.value) {
                runAction.pause();
                const result = evaluateRun(getRows(), frames.value, getLevel());
                if (result) {
                    message.value = result;
                    onFinish?.(false);
                    return;
                }
                won.value = true;
                message.value =
                    getLevel() < 0
                        ? '试玩成功！可以把作品分享给朋友啦。'
                        : '成功到家！一共走了 ' +
                          frames.value.filter((item) => !item.skip).length +
                          ' 步。';
                onFinish?.(true);
                return;
            }
            if (current.event) message.value = current.event;
            else if (current.conditional) {
                message.value = current.skip
                    ? '脚下没有花，跳过这一条。'
                    : '脚下开花了，执行这条方向指令。';
            } else if (current.picked) message.value = '采到一根胡萝卜！';
            else message.value = '看看下一块，小兔会走到哪里？';
            if (running.value) timer = setTimeout(runAction.step, 540 / speed.value);
        },

        toggle() {
            if (running.value) {
                runAction.pause();
                return;
            }
            if (!frames.value.length || issue.value) return;
            if (finished.value) runAction.reset();
            running.value = true;
            runAction.step();
        }
    };
    return {
        board,
        frameIndex,
        frame,
        frames,
        running,
        won,
        speed,
        preview,
        plan,
        message,
        issue,
        route,
        collected,
        runAction
    };
}
