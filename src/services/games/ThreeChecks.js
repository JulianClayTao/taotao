// 同一手的双将只记一次。将军进度不同，哪怕棋子位置相同也不属于重复局面。
export class ThreeChecks {
    constructor(engine) {
        this.engine = engine;
        this.scores = [0, 0];
        this.history = [this.key()];
        this.positions = new Map([[this.history[0], 1]]);
    }

    key() {
        return this.engine.fen().split(' ').slice(0, 4).join(' ') + '/' + this.scores.join('-');
    }

    push() {
        if (this.engine.isCheck()) this.scores[Number(this.engine.turn() === 'w')]++;
        const key = this.key();
        this.history.push(key);
        this.positions.set(key, (this.positions.get(key) || 0) + 1);
    }

    pop() {
        const key = this.history.pop();
        const count = this.positions.get(key);
        if (count === 1) this.positions.delete(key);
        else this.positions.set(key, count - 1);
        if (this.engine.isCheck()) this.scores[Number(this.engine.turn() === 'w')]--;
    }

    get won() {
        return this.scores.includes(3);
    }

    draw() {
        if (this.engine.isStalemate()) return '无子可动';
        if (this.positions.get(this.history.at(-1)) >= 3) return '三次重复';
        if (this.engine.isDrawByFiftyMoves()) return '自然限着';
        // 单马、单象仍可将军，只有双裸王失去取胜可能。
        if (!/[pnbrq]/i.test(this.history.at(-1).split(' ')[0])) return '只剩双王';
        return '';
    }

    advantage(side) {
        const points = [0, 2.1, 6.8];
        return points[this.scores[side]] - points[this.scores[1 - side]];
    }
}
