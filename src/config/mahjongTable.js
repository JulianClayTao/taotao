// 桌面模型每单位对应 38 毫米，牌长、牌宽、厚度按 42 号牌换算。
const mm = 1 / 38;

export const cabinetSize = { width: 21, length: 17.9, bottom: -0.94 };

export const tileSize = {
    length: 42 * mm,
    width: 31 * mm,
    depth: 21 * mm,
    edge: 2 * mm
};
