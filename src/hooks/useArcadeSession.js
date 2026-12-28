import {
    watch,
    computed,
    reactive,
    onMounted,
    shallowRef,
    onBeforeUnmount,
    shallowReactive
} from 'vue';

import { botPause } from '@/config/kingdomsDeck';
import { newRecord, readLibrary, saveLibrary, rememberFrame } from '@/utils/games/arcadeRecords';
import { createArcadeSound } from '@/services/games/arcadeSound';
import ArcadeWorker from '@/workers/arcadeWorker?worker';

export function useArcadeSession(id, selection) {
    const shelf = shallowReactive(readLibrary(id));
    shelf.settings = reactive(shelf.settings);
    shelf.stats = reactive(shelf.stats);
    const prefs = shelf.settings;
    const run = reactive({
        paused: false,
        returning: false,
        modal: false,
        auto: false,
        pending: false,
        animating: false,
        playing: false,
        error: ''
    });
    const frame = shallowRef(null);
    const advice = shallowRef(null);
    const forecast = shallowRef(null);
    const cue = shallowRef(null);
    const replay = shallowRef(null);
    const practice = shallowRef(null);
    const settlement = shallowRef(null);
    const sound = createArcadeSound(id);
    const clocks = shallowRef(null);
    let clockTimer, clockStarted;
    let elapsed = 0;
    let worker, timer, held, liveRecord;
    let requested = 0;
    let previewId = 0;
    let queuedSeek = null;
    const snapshot = computed(() => frame.value?.snapshot);
    const frozen = computed(() => run.paused || run.modal || !!run.error);
    const busy = computed(() => frozen.value || run.pending || run.animating);
    const canAct = computed(() => {
        if (busy.value || replay.value || run.auto) return false;
        return snapshot.value?.turn === 0 && !snapshot.value.result;
    });
    const scope = computed(() => {
        if (run.auto || (selection.source === null && selection.focus === null)) return null;
        return { source: selection.source, target: selection.focus };
    });
    const suggestion = computed(() => {
        if (!prefs.hints || frozen.value || run.animating || replay.value) return null;
        return advice.value;
    });

    function spent() {
        if (clockStarted == null) return elapsed;
        return elapsed + Math.round(performance.now() - clockStarted);
    }

    function tick() {
        const live = frame.value;
        if (!live?.clocks) return;
        const side = live.snapshot.turn;
        const remaining = [...live.clocks];
        remaining[side] = Math.max(0, remaining[side] - spent());
        clocks.value = remaining;
        if (!remaining[side] && clockStarted != null) {
            request('play', { by: side ? 'bot' : 'human' });
        }
    }

    function stopClock() {
        clearInterval(clockTimer);
        elapsed = spent();
        clockStarted = null;
    }

    function saveClock() {
        if (!frame.value?.clocks || replay.value || practice.value || !shelf.current) return;
        shelf.current.elapsed = spent();
        saveLibrary(id, shelf);
    }

    function syncClock() {
        stopClock();
        if (!frame.value?.clocks || replay.value || snapshot.value.result) return;
        if (busy.value) {
            saveClock();
            return;
        }
        clockStarted = performance.now();
        clockTimer = setInterval(tick, 100);
        tick();
    }

    function enableSound() {
        if (prefs.sound) sound.enable();
    }

    function playSound(kind, count) {
        if (prefs.sound && !frozen.value) sound.play(kind, count);
    }

    function fail(message) {
        clearTimeout(timer);
        run.error = message || '对局加载失败，请重试。';
        run.auto = false;
        run.playing = false;
        run.pending = false;
    }

    function finishCue(value) {
        cue.value = value;
        run.animating = !!value;
    }

    function receive(data) {
        if (data.error) return fail(data.error);
        if ('forecast' in data) {
            if (data.revision === frame.value?.revision && data.request === previewId)
                forecast.value = data.forecast;
            return;
        }
        if ('advice' in data) {
            if (data.revision === frame.value?.revision && data.request === requested)
                advice.value = data.advice;
            return;
        }
        // 暂停时保留正在计算的回复，继续后才推进棋盘和存档。
        if (frozen.value && ['play', 'seek'].includes(data.type)) {
            held = data;
            return;
        }
        const previous = frame.value;
        const next = data.snapshot;
        const forward = data.cursor === previous?.cursor + 1;
        const changed = next.event?.serial !== previous?.snapshot.event?.serial;
        stopClock();
        elapsed = data.record?.elapsed ?? 0;
        run.pending = false;
        advice.value = null;
        frame.value = data;
        clocks.value = data.clocks;
        if (data.clocks && elapsed) tick();
        if (replay.value) {
            if (queuedSeek !== null) {
                const to = queuedSeek;
                queuedSeek = null;
                if (to !== data.cursor) return seek(to);
            }
            if (data.cursor === replay.value.cursor) run.playing = false;
        } else if (practice.value) {
            if (next.result) run.auto = false;
        } else {
            liveRecord = data.record;
            if (data.type !== 'load' || !next.result) {
                settlement.value = rememberFrame(shelf, data.record, next);
                saveLibrary(id, shelf);
            }
            if (next.result) run.auto = false;
        }
        if (forward && !prefs.fast && next.cues?.length) run.animating = true;
        if (data.type === 'undo' || data.type === 'redo') playSound('rewind');
        else if (forward && (changed || next.outcome || data.moment)) {
            const effect = data.moment || next.event?.effect;
            playSound(next.outcome || effect, next.captured?.length);
        }
    }

    function load(record, playback = false, origin = 0, branch = false) {
        clearTimeout(timer);
        saveClock();
        stopClock();
        clocks.value = null;
        worker?.terminate();
        run.auto = false;
        run.playing = false;
        run.error = '';
        run.pending = true;
        finishCue(null);
        frame.value = null;
        advice.value = null;
        replay.value = playback ? record : null;
        practice.value = branch ? { record, origin } : null;
        held = null;
        requested = 0;
        queuedSeek = null;
        try {
            const current = new ArcadeWorker();
            worker = current;
            current.onmessage = ({ data }) => {
                if (current === worker) receive(data);
            };
            current.onerror = (event) => {
                if (current === worker) fail(event.message);
            };
            current.postMessage({
                type: 'load',
                id,
                record,
                replay: playback,
                origin,
                practice: branch
            });
        } catch (error) {
            fail(error.message);
        }
    }

    function start(options) {
        shelf.damaged = false;
        run.returning = false;
        run.paused = false;
        settlement.value = null;
        liveRecord = newRecord(id, options);
        load(liveRecord);
    }

    function request(type, extra = {}) {
        if (!frame.value || run.pending || run.error) return;
        clearTimeout(timer);
        const used = spent();
        if (frame.value.clocks) stopClock();
        run.pending = true;
        worker.postMessage({ type, revision: frame.value.revision, elapsed: used, ...extra });
    }

    function dismiss() {
        previewId++;
        forecast.value = null;
    }

    function confirm() {
        if (!canAct.value || !forecast.value || forecast.value.loading) return;
        const { index } = forecast.value;
        dismiss();
        request('play', { by: 'human', index });
    }

    function play(index) {
        if (!canAct.value || !frame.value.options[index]) return;
        if (!prefs.preview) return request('play', { by: 'human', index });
        if (forecast.value?.index === index) return confirm();
        const { revision, options } = frame.value;
        forecast.value = { ...options[index], loading: true };
        worker.postMessage({ type: 'preview', index, revision, request: ++previewId });
        playSound('select');
    }

    function assist() {
        if (canAct.value) request('play', { by: 'assist', scope: scope.value });
    }

    function toggleAuto() {
        if (run.auto) {
            run.auto = false;
            return;
        }
        if (!snapshot.value || replay.value || snapshot.value.result || frozen.value) return;
        run.auto = true;
    }

    function togglePause() {
        run.paused = !run.paused;
        run.returning = false;
    }

    function navigate(type) {
        if (busy.value || replay.value) return;
        if (type === 'undo' && !frame.value.canUndo) return;
        if (type === 'redo' && !frame.value.canRedo) return;
        run.auto = false;
        request(type);
    }

    function watchRecord(record = liveRecord, origin = 0, branch = false) {
        if (!record?.cursor || practice.value) return;
        run.paused = false;
        run.returning = false;
        load(record, !branch, origin, branch);
    }

    function tryMove() {
        if (!replay.value || !snapshot.value || busy.value || snapshot.value.result) return;
        load(replay.value, false, frame.value.cursor, true);
    }

    function endPractice(restart = false) {
        if (!practice.value) return;
        const { record, origin } = practice.value;
        run.paused = false;
        load(record, !restart, origin, restart);
    }

    function leaveReplay() {
        if (!liveRecord) {
            replay.value = null;
            return fail(shelf.warning);
        }
        run.paused = !settlement.value;
        load(liveRecord);
    }

    function enter() {
        if (shelf.damaged) return fail(shelf.warning);
        if (!shelf.current) {
            const last = shelf.recent[0]?.record;
            if (last?.trial) return start({ setup: { variant: last.setup.variant } });
            return start(
                last ? { mode: last.mode, hero: last.hero, setup: last.setup } : undefined
            );
        }
        liveRecord = shelf.current;
        run.returning = true;
        run.paused = true;
        load(liveRecord);
    }

    function retry() {
        if (practice.value) return endPractice(true);
        if (!replay.value && !liveRecord) {
            const saved = readLibrary(id);
            Object.assign(prefs, saved.settings);
            Object.assign(shelf.stats, saved.stats);
            shelf.current = saved.current;
            shelf.recent = saved.recent;
            shelf.progress = saved.progress;
            shelf.cleared = saved.cleared;
            shelf.damaged = saved.damaged;
            shelf.warning = saved.warning;
            return enter();
        }
        load(replay.value || liveRecord, !!replay.value);
    }

    function seek(to, continuous = false) {
        if (!replay.value) return;
        if (!continuous) run.playing = false;
        if (to < 0 || to > replay.value.cursor) return;
        if (run.pending) {
            queuedSeek = to;
            return;
        }
        finishCue(null);
        request('seek', { cursor: to });
    }

    function togglePlayback() {
        if (!replay.value || !frame.value) return;
        run.playing = !run.playing;
        if (run.playing && frame.value.cursor === replay.value.cursor) seek(0, true);
    }

    function moveDelay(standard, quick) {
        if (
            !prefs.fast &&
            snapshot.value.strategy &&
            ['破军', '固守', '调粮', '同策'].includes(frame.value.moment)
        )
            return 1180;
        const delay = prefs.fast ? quick : standard;
        if (!frame.value.clocks) return delay;
        const remaining = frame.value.clocks[snapshot.value.turn] - spent();
        // 读秒时优先留给走子，避免固定的演出等待消耗完最后几秒。
        return Math.max(0, Math.min(delay, Math.floor(remaining / 48)));
    }

    function advance() {
        clearTimeout(timer);
        if (frozen.value) return;
        if (held) {
            const data = held;
            held = null;
            receive(data);
            return;
        }
        if (busy.value || !snapshot.value) return;
        if (replay.value) {
            if (run.playing)
                timer = setTimeout(
                    () => seek(frame.value.cursor + 1, true),
                    prefs.fast ? 155 : 850
                );
            return;
        }
        if (snapshot.value.result) return;
        const { revision } = frame.value;
        if (snapshot.value.turn === 0) {
            const key = JSON.stringify([revision, scope.value]);
            if ((prefs.hints || run.auto) && requested !== key) {
                requested = key;
                advice.value = null;
                worker.postMessage({
                    type: 'suggest',
                    revision,
                    request: key,
                    scope: scope.value,
                    elapsed: spent()
                });
            }
            if (run.auto && advice.value) {
                timer = setTimeout(() => request('play', { by: 'assist' }), moveDelay(950, 105));
            }
            return;
        }
        let delay = 420;
        if (id === 'werewolf') delay = 650;
        if (id === 'kingdoms') delay = botPause;
        timer = setTimeout(
            () => request('play', { by: 'bot', level: prefs.difficulty }),
            moveDelay(delay, 100)
        );
    }

    function onVisibility() {
        if (!document.hidden) return;
        if (replay.value) run.playing = false;
        else if (snapshot.value && !snapshot.value.result) run.paused = true;
    }

    watch(
        [frame, () => prefs.preview, () => run.auto, () => selection.source, () => selection.focus],
        dismiss
    );
    watch([frame, busy, replay], syncClock);
    watch(
        () => [
            frame.value,
            advice.value,
            scope.value,
            run.pending,
            run.animating,
            run.playing,
            run.auto,
            frozen.value,
            prefs.fast,
            prefs.hints
        ],
        advance
    );
    watch(prefs, () => {
        if (!prefs.sound) sound.close();
        if (prefs.fast && run.animating) finishCue(null);
        saveLibrary(id, shelf);
    });
    onMounted(() => {
        document.addEventListener('visibilitychange', onVisibility);
        window.addEventListener('pagehide', saveClock);
        enter();
    });
    onBeforeUnmount(() => {
        document.removeEventListener('visibilitychange', onVisibility);
        window.removeEventListener('pagehide', saveClock);
        saveClock();
        stopClock();
        clearTimeout(timer);
        worker?.terminate();
        worker = null;
        sound.close();
    });

    return {
        run,
        shelf,
        prefs,
        frame,
        forecast,
        snapshot,
        suggestion,
        cue,
        busy,
        canAct,
        replay,
        practice,
        settlement,
        clocks,
        controls: {
            start,
            play,
            dismiss,
            confirm,
            assist,
            toggleAuto,
            togglePause,
            navigate,
            watchRecord,
            tryMove,
            endPractice,
            leaveReplay,
            retry,
            seek,
            togglePlayback,
            finishCue,
            enableSound,
            playSound
        }
    };
}
