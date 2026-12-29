import { makeRounds } from '../../utils/learning/explore/rounds.js';

export const waters = [
    ['阳光带', 0, '这里阳光充足，许多浮游植物能进行光合作用。', '#159fbe'],
    ['暮光带', 200, '只剩微弱的阳光，许多动物会自己发光。', '#195d94'],
    ['午夜带', 1000, '没有阳光，许多动物要靠触觉、嗅觉或发光交流。', '#163871'],
    ['深渊带', 4000, '海底平原很广阔，细碎的有机物像雪一样落下。', '#14265a'],
    ['海沟带', 6000, '海沟深处压力巨大，有适应高压的特殊动物。', '#181640']
];
// 深度用于虚拟科考任务，仅代表一次模拟观察。海区和个体之间会有差异。
export const creatures = [
    ['小丑鱼', 10, 'clown', '橙色身体，白色条带', '海葵的触手可以为小丑鱼提供庇护。'],
    ['绿海龟', 20, 'turtle', '背着圆壳，用鳍状肢划水', '海龟在水里游泳，也要到水面呼吸空气。'],
    ['蓝鲸', 60, 'whale', '蓝灰色巨人，尾鳍横着展开', '蓝鲸用鲸须过滤海水中的磷虾等小动物。'],
    ['海马', 10, 'horse', '头像小马，尾巴能卷起来', '雄海马用育儿袋照顾幼小的海马。'],
    ['海星', 30, 'star', '五条腕从中央伸出', '海星用腕下面的小管足缓慢移动。'],
    ['月亮水母', 20, 'jelly', '透明小伞，伞下飘着细丝', '水母收缩伞状身体，把水推出去就能移动。'],
    ['宽吻海豚', 40, 'dolphin', '嘴部前伸，背鳍像弯月', '海豚会发出声音，借回声寻找目标。'],
    [
        '珊瑚虫',
        10,
        'coral',
        '成群的小动物，家像彩色树枝',
        '很多造礁珊瑚体内住着能进行光合作用的藻类。'
    ],
    ['章鱼', 50, 'octo', '大脑袋，八条灵活的腕', '章鱼能用吸盘抓住东西，许多种类还能变色。'],
    ['蝠鲼', 70, 'ray', '身体扁宽，胸鳍像两扇翅膀', '蝠鲼张开大嘴过滤海水里的浮游生物。'],
    ['灯笼鱼', 450, 'lights', '身体两侧排着小灯', '很多灯笼鱼晚上游到较浅的水层觅食。'],
    [
        '吸血乌贼',
        750,
        'vamp',
        '深红斗篷，腕之间有薄膜',
        '它能收集沉降的有机碎屑，名字虽吓人却不吸血。'
    ],
    ['管眼鱼', 650, 'glass', '透明头罩里有一对绿色管状眼', '眼睛可以在透明的头罩里转动。'],
    [
        '冠水母',
        800,
        'crown',
        '深红钟形身体，像一顶王冠',
        '受到惊扰时，有些深海水母会发出一圈圈亮光。'
    ],
    [
        '银斧鱼',
        400,
        'silver',
        '侧面很薄，银亮身体像小斧子',
        '腹部的发光器可以减弱从下方看到的剪影。'
    ],
    ['抹香鲸', 850, 'sperm', '方形大脑袋，身影很长', '它能潜入深水捕食，仍然需要上浮换气。'],
    ['巨型乌贼', 900, 'squid', '长长的触腕和一双大眼睛', '巨大的眼睛有利于在微光中发现动静。'],
    ['深海鮟鱇', 1250, 'angler', '头上挑着发亮的小灯', '一些雌性深海鮟鱇用发光诱饵吸引猎物。'],
    ['鹈鹕鳗', 1600, 'eel', '大嘴巴，细长的尾巴', '大嘴可以张开，身体却细长得像一条带子。'],
    [
        '大王具足虫',
        1150,
        'isopod',
        '一节节的背甲，许多小足',
        '它是生活在海底的甲壳动物，能取食动物残骸。'
    ],
    ['小飞象章鱼', 2800, 'dumbo', '头两侧有像耳朵的鳍', '它扇动一对鳍在深海里游动。'],
    [
        '深海龙鱼',
        1400,
        'dragon',
        '深色长身体，下巴有诱饵',
        '一些龙鱼下巴上的发光器能帮助引诱猎物。'
    ],
    ['玻璃海绵', 2100, 'sponge', '身体像一只带孔的长花瓶', '许多玻璃海绵的骨架含有二氧化硅。'],
    [
        '三脚架鱼',
        3200,
        'tripod',
        '长鳍条像支架，撑在海底',
        '它把身体撑离底部，让水流把食物带到附近。'
    ],
    ['海猪', 4600, 'pig', '粉红色身体，短短的管足', '海猪是海参的亲戚，能在深海泥地上寻找食物。'],
    ['深海蛇尾', 4300, 'brittle', '中央是个小圆盘，五条细长的腕', '蛇尾主要靠摆动灵活的腕来移动。'],
    ['深海海参', 5200, 'cuke', '长筒形身体，前端有触手', '许多海参从海底沉积物里获得食物。'],
    [
        '海沟钩虾',
        7500,
        'shrimp',
        '身体侧扁弯曲，两根长触角',
        '一些钩虾可以在海沟深处取食有机碎屑。'
    ],
    [
        '海沟狮子鱼',
        7900,
        'snail',
        '浅色柔软的身体，大头细尾',
        '这里的狮子鱼指深海狮子鱼科的鱼，英文名是 snailfish。'
    ],
    [
        '海沟海参',
        6800,
        'cuke',
        '海沟底部的长筒身体，周围有触手',
        '不同海参适应不同水深，有些种类生活在海沟。'
    ]
].map(([name, depth, shape, clue, fact], id) => ({ id, name, depth, shape, clue, fact }));

// 每套修复任务有明确的保护目标。清理只在虚拟场景进行。
const cleanup = [
    ['海龟湾', '漂浮塑料袋', '海龟可能把塑料袋当成食物。'],
    ['珊瑚礁', '废弃渔网', '废网可能缠住动物或覆盖珊瑚。'],
    ['海草床', '饮料瓶', '塑料瓶会逐渐碎裂成更小的碎片。'],
    ['海星滩', '易拉罐', '金属垃圾会占用海底动物生活的空间。'],
    ['水母港', '塑料吸管', '重复使用合适的餐具可以减少塑料垃圾。'],
    ['海豚湾', '废弃钓线', '钓线可能缠住动物的鳍。'],
    ['海马园', '包装袋', '一次性包装随水流漂移，会影响海洋动物。'],
    ['蓝鲸航道', '废轮胎', '大件垃圾也会落入海洋。'],
    ['章鱼洞', '泡沫盒', '泡沫容易碎裂，很难完全清理。'],
    ['蝠鲼礁', '塑料杯', '把垃圾带离海滩，避免潮水将它卷走。']
];
export const trash = cleanup.map(([, item]) => item);
// 每个海湾都有对应的观察对象，其余居民按难度轮换。
const residents = [1, 7, 0, 4, 5, 6, 3, 2, 8, 9];

export const oceanModes = [
    {
        id: 'dive',
        title: '潜艇下潜',
        action: '记录',
        guide: '移动深度杆，观察水色和光线。到达目标后记录发现。',
        rounds: makeRounds(creatures, (animal, i, level) => {
            const start = level === 0 ? 0 : Math.max(0, animal.depth - ((i % 4) + 1) * 50);
            const prompt =
                level === 0
                    ? '把潜艇开到 ' + animal.depth + ' 米，寻找' + animal.name + '。'
                    : '从 ' +
                      start +
                      ' 米再下潜 ' +
                      (animal.depth - start) +
                      ' 米，寻找' +
                      animal.name +
                      '。';
            return {
                title: animal.name,
                animal,
                prompt,
                start,
                hint: '观察点在水下 ' + animal.depth + ' 米。可以用加减按钮微调。'
            };
        })
    },
    {
        id: 'light',
        title: '探照寻踪',
        action: '拍照',
        guide: '点一下或拖动光束，找到线索中的动物，再给它拍照。',
        rounds: makeRounds(creatures, (animal, i, level) => {
            const options = [animal];
            for (let offset = 1; offset < creatures.length; offset++) {
                const other = creatures[(i + 7 + offset) % creatures.length];
                if (!options.some((item) => item.shape === other.shape)) options.push(other);
                if (options.length === 3 + level) break;
            }
            return {
                title: '寻踪 ' + (i + 1),
                animal,
                options,
                prompt: animal.clue + '。把光照向它！',
                hint: '要找的是' + animal.name + '。' + animal.fact
            };
        })
    },
    {
        id: 'reef',
        title: '守护海湾',
        action: '修复',
        guide: '只点要回收的物品，保留海洋生物。再次点击可取消。',
        rounds: makeRounds([...cleanup, ...cleanup, ...cleanup], ([name, item, fact], i, level) => {
            const targets = [item];
            if (level > 0) targets.push(trash[(i + 3) % 10]);
            if (level === 2) targets.push(trash[(i + 7) % 10]);
            const home = residents[i % residents.length];
            const keep = [0, 2 + level, 6 + level].map((offset) => creatures[(home + offset) % 10]);
            const options = [...targets, ...keep];
            if (level === 2) options.push(trash[(i + 5) % 10]);
            return {
                title: name,
                targets,
                options,
                animal: keep[0],
                fact,
                prompt:
                    level < 2
                        ? '在' + name + '回收所有垃圾，别带走小动物。'
                        : '分批回收，本轮只找' + targets.join('、') + '。',
                hint: '本轮应回收' + targets.join('、') + '。'
            };
        })
    }
];
