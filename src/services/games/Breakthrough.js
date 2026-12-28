const hill = ['d4', 'e4', 'd5', 'e5'];

// 对弈、试走和撤回共用同一胜负条件。兵卒不能后退，只在第一次越过目标线时得分。
export class Breakthrough {
    constructor(engine, east) {
        this.engine = engine;
        this.east = east;
        this.goal = east ? 2 : 1;
        this.scores = [0, 0];
        this.history = [];
        this.visited = new Set([engine.hash()]);
    }

    scoresMove(move, side) {
        if (!this.east) return move.piece === 'k' && hill.includes(move.to);
        if (move.piece !== 'p') return false;
        const from = side ? '4' : '5';
        const to = side ? '3' : '6';
        return move.from[1] === from && move.to[1] === to;
    }

    finishes(move, side) {
        return this.scores[side] + 1 === this.goal && this.scoresMove(move, side);
    }

    push(move) {
        const side = Number(this.engine.turn() === 'w');
        const scored = this.scoresMove(move, side);
        if (scored) this.scores[side]++;
        this.history.push(scored ? side : null);
        return scored;
    }

    // 仅实战与读谱落子写入，搜索分支不把虚拟位置带回原局。
    remember() {
        this.visited.add(this.engine.hash());
    }

    repeats() {
        return this.visited.has(this.engine.hash());
    }

    pop() {
        const side = this.history.pop();
        if (side !== null) this.scores[side]--;
    }

    get won() {
        return this.scores.includes(this.goal);
    }

    draw() {
        if (this.engine.isStalemate() && !this.east) return '无子可动';
        if (this.engine.isThreefoldRepetition()) return '三次重复';
        if (this.engine.isDrawByFiftyMoves()) return '自然限着';
        if (this.east && this.engine.isInsufficientMaterial()) return '子力不足';
        return '';
    }

    // 王丘即使只剩双王仍可取胜。用于判断进攻紧迫度，不把直线距离当作合法路径。
    progress(pieces) {
        const scores = [0, 0];
        for (const p of pieces) {
            if (!p) continue;
            const side = Number(p.color === 'b');
            const rank = Number(p.square[1]);
            if (this.east && p.type === 'p') {
                const y = side ? 9 - rank : rank;
                if (y < 6) scores[side] += [0, 0, 0, 0.35, 1.2, 3.4][y];
            } else if (!this.east && p.type === 'k') {
                const dx = Math.abs(p.square.charCodeAt(0) - 100.5) - 0.5;
                const dy = Math.abs(rank - 4.5) - 0.5;
                scores[side] = [10, 4.3, 1.55, 0.4, 0][Math.max(dx, dy)];
            }
        }
        if (this.east) return scores.map((n, i) => n + this.scores[i] * 7.5);
        return scores;
    }

    targets(index) {
        if (!this.east) return hill.map(index);
        return ['6', '3'].flatMap((rank) => Array.from('abcdefghi', (file) => index(file + rank)));
    }

    priority(move, side) {
        if (this.finishes(move, side)) return 10000;
        if (this.east) {
            if (this.scoresMove(move, side)) return 56;
            if (move.piece === 'p' && move.from[1] !== move.to[1]) {
                const rank = Number(move.to[1]);
                if ((side ? 9 - rank : rank) <= 5) return 9;
            }
        } else if (move.piece === 'k') {
            const range = (s) =>
                Math.max(Math.abs(s.charCodeAt(0) - 100.5), Math.abs(Number(s[1]) - 4.5));
            return 12 * (range(move.from) - range(move.to));
        }
        return 0;
    }

    // 只在有下一步突破可能时生成完整应手，避免每个叶节点重复枚举。
    imminent(side) {
        const color = side ? 'b' : 'w';
        if (this.east) {
            if (!this.scores[side]) return false;
            const rank = side ? '4' : '5';
            return Array.from('abcdefghi').some((file) => {
                const p = this.engine.get(file + rank);
                return p?.type === 'p' && p.color === color;
            });
        }
        for (const file of 'cdef')
            for (const rank of '3456') {
                const p = this.engine.get(file + rank);
                if (p?.type === 'k' && p.color === color) return true;
            }
        return false;
    }
}
