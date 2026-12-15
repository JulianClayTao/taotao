import { shallowReactive } from 'vue';

// 填色交换单个色块，画笔按一次完整笔画交换快照，清空也只占一步。
export function usePaintHistory(exchange) {
    const history = shallowReactive([]);
    const future = shallowReactive([]);

    function move(from, to) {
        if (!from.length) return;
        const inverse = exchange(from.pop());
        to.push(inverse);
    }

    function remember(snapshot) {
        future.length = 0;
        history.push(snapshot);
        if (history.length > 45) history.shift();
    }

    function reset() {
        history.length = 0;
        future.length = 0;
    }

    return {
        history,
        future,
        remember,
        reset,
        undo: () => move(history, future),
        redo: () => move(future, history)
    };
}
