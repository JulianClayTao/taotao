import goArt from '@/assets/arcade/go.webp';
import chessArt from '@/assets/arcade/chess.webp';
import armyArt from '@/assets/arcade/junqi.webp';
import fiveArt from '@/assets/arcade/gomoku.webp';
import eastArt from '@/assets/arcade/xiangqi.webp';
import warArt from '@/assets/arcade/kingdoms.webp';
import wolfArt from '@/assets/arcade/werewolf.webp';
import roomArt from '@/assets/mahjong/arcadeRoom.webp';

export const arcadeGames = [
    {
        id: 'kingdoms',
        name: '三国杀',
        edition: '五人身份局',
        en: 'WAR COUNCIL',
        accent: '#edb261',
        art: warArt,
        backdrop: roomArt,
        command: '行动',
        log: '战报',
        description: '围坐点将台，出牌、响应与救援，争夺阵营胜利。',
        rules: '五人身份局，主公先手。主忠消灭反贼和内奸，反贼击败主公，内奸须独自存活。点将开局可选经典版（标准牌和 EX 牌共 108 张）或军争版（额外加入 52 张）。两版共用标准二十五将，主公技仅主公生效。轮到你响应时，在手牌栏选择牌和目标，或主动放弃。'
    },
    {
        id: 'werewolf',
        name: '狼人杀',
        edition: '九人屠边局',
        en: 'MOON TRIBUNAL',
        accent: '#c1a4ff',
        art: wolfArt,
        command: '发言与表决',
        log: '议事记录',
        description: '在月下村庄查验身份、听取证词并投票放逐。',
        rules: '三狼、三民与预言家、女巫、猎人各一。夜间依次袭击、查验、用药，女巫不可自救，同夜只用一瓶药。白天选择发言立场，再投票放逐；平票复投，仍平则无人出局。猎人被毒不可开枪。好人逐尽狼人，狼人淘汰全部平民或神职即胜。'
    },
    {
        id: 'xiangqi',
        name: '象棋',
        edition: '楚河汉界',
        en: 'RIVER DUEL',
        accent: '#e9a176',
        art: eastArt,
        command: '行棋',
        log: '棋谱',
        description: '红方先行，在楚河汉界间调车、运炮、将军。',
        rules: '你执红先行。点击己方棋子，再点亮起的落点。马走日、象走田，炮隔子吃子，将帅不得照面。将死或困毙对方获胜。本桌按引擎的三次重复与自然限着判和。'
    },
    {
        id: 'junqi',
        name: '军棋',
        edition: '双人翻棋',
        en: 'FIELD SIGNAL',
        accent: '#a9d789',
        art: armyArt,
        command: '调度',
        log: '战地电报',
        description: '翻开暗棋侦察军情，沿铁路推进并夺得军旗。',
        rules: '首翻决定你的阵营。每手翻一枚暗棋，或移动一枚己方明棋。大吃小，同级同归，炸弹兑子，工兵排雷。铁路直行，工兵可转弯，行营中的棋受保护。此翻棋局的大本营按普通兵站处理，排净敌雷后可夺旗。无棋可走判负，连续 80 手无翻棋或交锋判和。'
    },
    {
        id: 'chess',
        name: '国际象棋',
        edition: '经典对弈',
        en: 'GRAND HALL',
        accent: '#e3c597',
        art: chessArt,
        command: '行棋选择',
        log: '对局记谱',
        description: '在立体棋台执白先行，以王车易位、升变和将杀决胜。',
        rules: '你执白先行。选择棋子和目标格，升变时可选四种棋子。支持王车易位、吃过路兵、将死、逼和及子力不足。本桌自动按三次重复和五十回合规则判和。'
    },
    {
        id: 'gomoku',
        name: '五子棋',
        edition: '自由连五',
        en: 'NEON FIVE',
        accent: '#69e6ef',
        art: fiveArt,
        command: '落点',
        log: '落子轨迹',
        description: '进入霓虹棋阵，横、竖或斜向连成五子。',
        rules: '十五路自由规则。黑先白后，点击空交点落子，横、竖或斜向率先连成至少五子即胜。无禁手，满盘仍无连五为和。'
    },
    {
        id: 'go',
        name: '围棋',
        edition: '九路数子',
        en: 'STONE GARDEN',
        accent: '#c0d8ac',
        art: goArt,
        command: '棋笥',
        log: '手顺',
        description: '在九路木棋盘围地提子，双停后标记死活并数子。',
        rules: '你执黑，九路中国数子，白贴 3¾ 子。无气提子，禁止自杀与全局同形。双方停着后，由你确认整块死棋再数子，或恢复行棋解决争议。活子与围空计面积，共有空不归双方。'
    }
];
