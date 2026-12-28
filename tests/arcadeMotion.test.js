import { Group } from 'three';
import test from 'node:test';
import assert from 'node:assert/strict';

import { skillProgress } from '../src/config/kingdomsDeck.js';
import { createMoveEffects } from '../src/services/games/moveEffects.js';

// 直接驱动 Three.js 的向量和对象树。测试不依赖显卡、画布或真实等待。
function railway(t) {
    const callbacks = new Map();
    const root = new Group();
    let serial = 0;
    const globals = {
        window: { matchMedia: () => ({ matches: false }) },
        requestAnimationFrame(callback) {
            callbacks.set(++serial, callback);
            return serial;
        },
        cancelAnimationFrame(key) {
            callbacks.delete(key);
        }
    };
    for (const [key, value] of Object.entries(globals)) {
        const original = Object.getOwnPropertyDescriptor(globalThis, key);
        Object.defineProperty(globalThis, key, { value, configurable: true });
        t.after(() => {
            if (original) Object.defineProperty(globalThis, key, original);
            else delete globalThis[key];
        });
    }
    t.mock.method(performance, 'now', () => 100);
    const box = (parent) => {
        const node = new Group();
        parent.add(node);
        return node;
    };
    const effects = createMoveEffects({
        id: 'junqi',
        root,
        accent: '#89ab78',
        box,
        keep: (item) => {
            t.after(() => item.dispose());
            return item;
        },
        mat: () => null,
        position: (i) => [i % 3, Math.floor(i / 3)],
        draw: () => {}
    });
    const token = new Group();
    token.userData.index = 8;
    function start(route) {
        token.position.set(2, 0.15, 2);
        effects.burst({ effect: '调动', from: 0, at: 8 }, { route, board: [] }, [token], true);
    }
    function tick(now) {
        assert.equal(callbacks.size, 1);
        const [key, action] = callbacks.entries().next().value;
        callbacks.delete(key);
        action(now);
        return token.position.toArray();
    }
    return { start, tick, callbacks, effects, root };
}

test('军棋动画 · 同帧时间早于开始时按起点绘制，经过转弯站抵达终点', (t) => {
    const { start, tick, effects, root, callbacks } = railway(t);
    start([0, 1, 2, 5, 8]);
    assert.deepEqual(tick(92), [0, 0.15, 0]);
    assert.deepEqual(tick(172.5), [2, 0.15, 0]);
    assert.deepEqual(tick(245), [2, 0.15, 2]);
    assert.equal(callbacks.size, 0);
    effects.dispose();
    assert.equal(root.children.length, 0);
    assert.equal(skillProgress(-6), 0);
});

test('军棋动画 · 重新落子取消旧帧，缺少中间站时直行，释放后没有悬空请求', (t) => {
    const { start, tick, callbacks, effects } = railway(t);
    start([0, 1, 2, 5, 8]);
    start([8]);
    assert.deepEqual(tick(95), [0, 0.15, 0]);
    assert.deepEqual(tick(270), [2, 0.15, 2]);
    start([0, 3, 6, 7, 8]);
    effects.dispose();
    assert.equal(callbacks.size, 0);
});
