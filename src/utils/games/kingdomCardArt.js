import { cardArtIndex, equipmentArt } from '../../config/kingdomsArt.js';
import { rankLabel, attackNames, equipmentSlot } from '../../config/kingdomsArmy.js';
import panelsUrl from '../../assets/arcade/cards/cardPanels.webp';

let loading;

export function loadCardPanels() {
    if (!loading) {
        const image = new Image();
        image.src = panelsUrl;
        loading = image
            .decode()
            .then(() => image)
            .catch(() => {
                loading = null;
                return null;
            });
    }
    return loading;
}

export function paintKingdomCard(ctx, card, theme, panels) {
    const slot = equipmentSlot(card.name);
    const basic = attackNames.includes(card.name) || ['闪', '桃', '酒'].includes(card.name);
    const kind = slot || (basic ? '基本' : '锦囊');
    const foil = slot ? '#e9bdff' : basic ? theme.contact : theme.accent;
    ctx.fillStyle = theme.base;
    ctx.fillRect(0, 0, 192, 272);
    ctx.fillStyle = theme.raised;
    ctx.fillRect(6, 6, 180, 260);
    if (panels) {
        const index = cardArtIndex[card.name] ?? equipmentArt[slot] ?? 6;
        const cell = panels.width / 3;
        ctx.drawImage(
            panels,
            (index % 3) * cell,
            Math.floor(index / 3) * cell,
            cell,
            cell,
            6,
            6,
            180,
            200
        );
    }
    // 暗部只压在牌名和角标后，缩成桌面小牌时仍能分辨插画和点数。
    const shade = ctx.createLinearGradient(0, 132, 0, 260);
    shade.addColorStop(0, 'transparent');
    shade.addColorStop(0.58, '#101321f0');
    shade.addColorStop(1, '#0c1020');
    ctx.fillStyle = shade;
    ctx.fillRect(6, 132, 180, 134);
    ctx.strokeStyle = foil;
    ctx.lineWidth = 2;
    ctx.strokeRect(5, 5, 182, 262);
    ctx.fillStyle = foil;
    ctx.fillRect(6, 6, 60, 5);
    ctx.fillRect(126, 261, 60, 5);

    const corner = (card.suit || '') + rankLabel(card.rank);
    if (corner) {
        ctx.fillStyle = '#101321f5';
        ctx.beginPath();
        ctx.moveTo(6, 11);
        ctx.lineTo(79, 11);
        ctx.lineTo(69, 45);
        ctx.lineTo(6, 45);
        ctx.fill();
        ctx.fillStyle = ['♥', '♦'].includes(card.suit) ? '#ff978b' : '#f4f6ff';
        ctx.font = 'bold 29px monospace';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.fillText(corner, 12, 29, 57);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff3d8';
    ctx.font = 'bold 46px "KaiTi", "STKaiti", serif';
    ctx.fillText(card.name, 96, 204, 163);
    ctx.fillStyle = foil;
    ctx.fillRect(22, 241, 27, 2);
    ctx.fillRect(143, 241, 27, 2);
    ctx.font = 'bold 22px "Microsoft YaHei", sans-serif';
    ctx.fillText(kind, 96, 242);
}
