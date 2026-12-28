import { isWolf, villageDeck } from '../../config/arcadeModes.js';
import { oddsPieces, timeControls } from '../../config/chessPuzzles.js';

function kingdoms(game, setup) {
    const { variant } = setup;
    const team = ['pairs', 'duel', 'siege', 'stratagem'].includes(variant);
    const rows = team ? game.guide.slice(0, 2) : [...game.guide];
    let intro = '五人局为一主、一忠、两反、一内。';
    if (variant === 'court') intro = '八人局为一主、二忠、四反、一内。';
    if (variant === 'siege') {
        intro =
            '你与赤翼同伴协力打倒守将。你先手，首回合通常少摸一张。阵亡后另一名同伴立刻补两张牌，接过指挥权。两人都阵亡则失败。';
        rows.unshift([
            '赤壁军令',
            '初始 1 令，我方主将每回合开始先补 1 令，上限 3 令。可保留或发一条指令。列盾用 1 令抵挡下一次伤害中的 1 点，运粮用 2 令让在场同伴各摸一张，借风用 3 令对守将造成 1 点火焰伤害，可传导。'
        ]);
        rows.push([
            '守将破釜',
            '守将体力上限加四，起手六张，每个未跳过的摸牌阶段额外摸一张。体力首次降到一半或以下，额外摸牌增到两张，每回合通常可出两张杀。恢复体力也不会退出破釜。'
        ]);
    } else if (team) {
        intro =
            variant !== 'pairs'
                ? '单挑采用一人一将，击败对手获胜。'
                : '你和对席组成赤翼队，两侧为玄羽队。消灭对方两人获胜，阵亡后可观战，按队伍结算。';
        if (variant === 'stratagem') {
            intro =
                '单挑对决。双方各行动一次为一轮，每轮开始先暗选一策，同时揭晓。不能连用同一策。击败对手获胜。';
            rows.unshift(
                [
                    '猜策',
                    '破军克调粮，调粮克固守，固守克破军。猜中时只生效胜方军策，选中相同军策则双方都生效。双方上轮所选均会亮出，可据此推断剩余两种选择。'
                ],
                [
                    '用策',
                    '破军使本轮第一次命中并结算伤害的杀加 1 点伤害。固守抵消本轮首次受到的 1 点伤害。调粮立即摸两张牌。未用掉的效果在下轮暗选前消失。'
                ]
            );
        }
        rows.push([
            '公开阵营',
            '不设主公，不发动主公技。先手的第一个摸牌阶段通常只摸一张。' +
                (variant === 'pairs' ? '队友阵亡时，存活的同伴立即补两张牌。' : '')
        ]);
    } else {
        intro += '主公先手，体力上限加一。主忠消灭反贼和内奸，反贼击败主公，内奸须独自存活。';
        rows.push([
            '身份奖惩',
            '击败反贼通常摸三张牌，主公误杀忠臣须弃掉全部手牌和装备。只有主公可以发动主公技。'
        ]);
    }
    rows.push([
        '看牌与选将',
        '三维视图中，悬停或长按手牌查看牌面用途，长按武将查看体力、技能和装备。松手不会出牌，轻点即可正常选择。武将技能有时可改变牌的用法。'
    ]);
    rows.push([
        '牌堆与武将',
        '经典版 108 张，军争版 160 张。新局可选 33 将，新将使用本桌设计的技能。对局达到 360 个角色回合仍未决胜按和局处理。'
    ]);
    return { intro, rows };
}

function werewolf(game, setup) {
    const { variant = 'village', badge = variant !== 'village' } = setup;
    const roles = villageDeck(variant, setup.pair);
    const specials = roles.filter((r) => r !== '平民' && !isWolf(r));
    const teams = roles.filter(isWolf).length;
    const wolves = roles.includes('狼王') ? '1 狼王、3 狼人' : teams + ' 狼';
    const intro =
        wolves +
        '、' +
        teams +
        ' 民，神职为' +
        specials.join('、') +
        '。好人逐尽狼人获胜，狼队淘汰所有平民或所有神职获胜。';
    const rows = [
        game.guide[0],
        ['用药', '女巫不可自救，每夜至多用一瓶药。解药用尽后不再告知当夜遇袭者。'],
        game.guide[1]
    ];
    if (variant === 'patrol') {
        rows[0] = [
            '双影夜巡',
            '狼队选一名非狼玩家袭击。巡夜人可选两位在场的其他玩家，只得知二人阵营是否相同。同一对不能重复查，可放弃。女巫各有一瓶解药和毒药。'
        ];
        rows[2] = [
            '真假证词',
            '巡查仅自己可见。巡夜人白天可公开实情，狼队可冒认巡夜人，自选两人谎报同阵或异阵。每个冒认者可用的证词总数等于已经过的夜数。其他身份只能信任或质疑。'
        ];
        rows.push([
            '串联线索',
            '若甲乙同阵、乙丙异阵，则甲丙也必定异阵。留心谁在发言，公开证词可能有假。点「票型与查验」对照投票、证词和手记。'
        ]);
    }
    if (roles.includes('守卫'))
        rows.push([
            '守卫先行动',
            '可守自己或空守，不可连续两夜守同一人。守护和解药各自能挡一次袭击，同守同救则失效。守护不能挡毒。'
        ]);
    if (roles.includes('白痴'))
        rows.push([
            '白痴翻牌',
            '被投出时亮明身份并存活，失去投票权和警徽资格，仍可发言，不再成为放逐候选。夜间遇袭或中毒照常出局。'
        ]);
    if (roles.includes('猎人'))
        rows.push(['猎人开枪', '阵亡后可开枪带走一名在场者，也可放弃。被女巫毒杀不能开枪。']);
    if (roles.includes('狼王')) {
        rows.push([
            '狼王追猎',
            '狼王属于狼队，预言家查验为狼。被放逐或被猎人开枪带走，可以反击带走一名在场者，也能放弃。被毒不能反击。狼王与猎人可以连锁，全部结算后先判胜，再移交警徽。若双方同时达到条件，好人全歼狼队优先。'
        ]);
        rows.push([
            '伪装身份',
            '狼队可以假报查杀或金水。金水指自称预言家并称某席是好人。狼人也能冒认守墓人，留意同一人前后身份与阵营表态的矛盾。'
        ]);
        rows.push([
            '守墓人的夜讯',
            '从第二夜起，存活的守墓人自动获悉上个白天被放逐者的阵营。无放逐就没有新消息。发言时可以公开墓讯，狼队也可以冒认。把证词和放逐票型交叉核对。'
        ]);
    }
    if (badge) {
        rows.push([
            '警长竞选',
            '首夜结算后，存活者报名、发言、决定是否退水。只剩一人则当选，候选之外的人投票。第一轮最高票并列者再发言、复投，仍平票或无人得票则无警长。'
        ]);
        rows.push([
            '警徽与归票',
            '警长决定发言方向并最后发言，放逐时计 1.5 票。警长出局后，可将警徽交给有资格的存活者，也可撕毁。'
        ]);
    }
    rows.push([
        '识别席位',
        '三维视图可点席名选择目标。悬停或长按查看本席已知的身份信息，松手不会投票。在「票型与查验」里可添加自己的判断。'
    ]);
    rows.push([
        '放逐与平票',
        '放逐最高票者。首次平票由未入围者复投，仍平则无人出局。连续五昼夜无人出局判和。'
    ]);
    return { intro, rows };
}

function junqi(game, setup) {
    const front = setup.variant === 'front';
    const four = front || setup.variant === 'four';
    const raid = setup.variant === 'raid';
    const open = setup.variant === 'open' || ((four || raid) && setup.open);
    let intro = four
        ? '红、蓝、金、绿依次行动，红金与蓝绿各为一队。被夺旗或无子可走时全军退场，消灭敌方两军获胜。'
        : '你执红先行。直接夺取军旗，或让对方无子可动即胜。';
    const visibility = open
        ? '双方军衔公开。'
        : '己方和盟军军衔可见。✦ 为未动暗子，◇ 为已动暗子。交锋后双方军衔公开，金点标示已暴露的军衔。司令阵亡亮出军旗。';
    const rows = [
        [
            '布阵',
            '每军 25 枚，行营留空。军旗入己方任一大本营，地雷只在后两排，炸弹不能放第一线。先点两枚棋子互换，或用预设重排。布阵完成才可行军。'
        ],
        [
            '军阶与胜负',
            '司令、军长、师长、旅长、团长、营长、连长、排长、工兵依次递减。大吃小、同级同归，炸弹兑子。工兵可排雷，布阵局不要求先排净地雷。'
        ],
        [
            '驻防与侦察',
            visibility + '军旗、地雷与已进大本营的棋子不能移动。行营内的棋子不能被攻击。'
        ],
        game.guide[2],
        [
            '铁路',
            '普通棋沿一条铁路行军，工兵可以连续转弯。' +
                (four ? '中央九站相通，相邻两翼的弧线视为直通铁路。' : '') +
                '连续 ' +
                (four ? 160 : 80) +
                (raid ? ' 手无交锋且没有新入营得分判和。' : ' 手无交锋判和。')
        ]
    ];
    if (raid) {
        intro = '把三封军情送到敌后。三支不同部队分别进入三座不同的敌方行营即胜。' + intro;
        rows.unshift([
            '送信',
            '每枚棋子只能送信一次，每座敌营只记一分。经过行营不算，离开或阵亡不扣分。已送信的部队可继续侦察、掩护或守营。'
        ]);
    }
    if (front) {
        intro = '先得 ' + (setup.points ?? 12) + ' 分，或消灭敌方两军。' + intro;
        rows.unshift([
            '枢纽争夺',
            '中央九站的四角和正中为据点。每轮红、蓝、金、绿依次行动，退场者跳过。轮末每控制一站得一分，经过不计，换防或失守不扣旧分。双方同时达标则高分胜，同分加赛。'
        ]);
    }
    return { intro, rows };
}

function gomoku(game, setup) {
    const rows = [...game.guide];
    const swap = setup.variant === 'swap';
    const restricted = setup.variant === 'renju' || (swap && setup.restricted);
    let intro = game.rules;
    if (setup.variant === 'six') {
        intro =
            '黑方首手一子，此后白黑轮流，每手连下两子。横、竖或斜向先连成六子或更多即胜，第一子成线立即结束。';
        rows.splice(
            1,
            rows.length - 1,
            [
                '联星',
                '本手的落点按先后标记。只要棋盘上还有空位，就要落完本手的棋子。双方无禁手，不夹吃，满盘无胜者判和。'
            ],
            [
                '两子防守',
                '对方连成四子且两端有空位，下手就能成六。冲六表示对方下手有成线机会。预览中的红圈标出一条仍可连六的路线，封住其中一点即可破坏这条线。'
            ]
        );
    }
    if (setup.variant === 'pairsCapture') {
        intro =
            '黑先白后，无禁手。横、竖、斜向连成五子或更多，或累计夹吃五对，先满足任一条件即胜。盘满无胜者判和。';
        rows.unshift([
            '夹珠',
            '新落子后，若一条线上紧邻两颗敌子，再隔一格是己子（己敌敌己），立即拿走这两颗敌子。一手可夹多个方向。主动走入夹缝不会被吃，连续三颗也不会被夹。'
        ]);
        rows.push([
            '拆线',
            '一手可以用夹吃拆掉对方的活四。被夹走的位置可重新落子，连五和夹吃并行计分。'
        ]);
    }
    if (restricted) {
        intro =
            '黑先白后。黑方恰好五连即胜，白方连成五子或更多即胜。黑方禁手以红叉标记，不能落子。';
        rows.unshift([
            '黑方禁手',
            '长连指连续六子或更多。四四指一手形成两个或更多不同的四，同一活四的两端只算一个四。三三指同时形成两个或更多能合法延伸为直活四的三。恰好五连优先，黑方无合法落点判负。'
        ]);
    }
    if (swap)
        rows.unshift([
            '三手交换',
            '摆子方依次落黑、白、黑。第一手在天元，第二手在中央 3×3，第三手在中央 5×5。另一方选择交换或保持颜色，之后白方先落子。'
        ]);
    return { intro, rows };
}

export function matchGuide(game, setup = {}) {
    const { id } = game;
    const { variant } = setup;
    if (id === 'kingdoms') return kingdoms(game, setup);
    if (id === 'werewolf') return werewolf(game, setup);
    if (id === 'junqi' && variant && variant !== 'flip') return junqi(game, setup);
    if (id === 'gomoku' && variant !== 'challenge') return gomoku(game, setup);
    const rows = [...game.guide];
    let intro = game.rules;
    if (variant === 'challenge') {
        if (id === 'go') {
            intro =
                '在标出的眼位内落子。守方要形成两个独立真眼，攻方要提净被围棋块。按题目指定的一方先行，外墙固定，不能在题外落子。';
            rows.pop();
        } else {
            const goals = {
                xiangqi: '将死或困毙对方',
                chess: '将死对方',
                gomoku: '横、竖或斜向连成至少五子'
            };
            intro = '按题目指定的一方先行，在限定步数内' + goals[id] + '。';
        }
        rows.unshift([
            '挑战计步',
            '只计算你落下的步数。能达成目标的走法均可过关。提示和托管可用于演练，通过记录保存在本机。'
        ]);
    } else if (id === 'go' && variant === 'liberty') {
        intro =
            '黑先白后，不可提子、自杀或停着。轮到一方时若没有合法落点，另一方立即获胜。无需数子或贴子。';
        rows.splice(
            0,
            rows.length,
            [
                '看气',
                '上下左右相连的同色棋子构成一块。紧邻该块的空交叉点是气。落子后双方每一块都必须留有气。'
            ],
            [
                '禁点',
                '点棋子查看整块的气。红叉表示本手不能落子，点按可看原因。双方可落点数可能不同，余量领先也未必能赢。'
            ],
            [
                '收束',
                '保留只有自己能下的点，先争双方都能走的点。让对方下一手必须提子或自杀就能取胜。'
            ]
        );
    } else if (id === 'go' && variant === 'race') {
        const start = setup.handicap
            ? '黑方预置 ' + setup.handicap + ' 子，白先。'
            : '黑先、白后。';
        intro = start + '先提走对方 ' + (setup.goal ?? 3) + ' 子或更多立即获胜，无需围地和贴目。';
        rows[2] = [
            '抢提与双停',
            '可先提后活，不能自杀。即便对方可以反提，达到目标当手即胜。双方连续停着时，提子多的一方获胜，数量相同判和。'
        ];
        rows.push([
            '局部作战',
            '先观察双方只剩一口气的棋块。可以延长己方的气，也可以先提对方，或同时打吃两块棋。'
        ]);
    } else if (id === 'go' && variant === 'odds') {
        intro =
            '黑方预置 ' +
            (setup.handicap ?? 2) +
            ' 子，白先行，白贴 0.5 点。黑子按固定顺序放在星位，五、七、九子时加天元。';
        rows[2] = ['终局判定', game.guide[2][1].replace('7.5', '0.5')];
    } else if (id === 'xiangqi' && variant === 'crossing') {
        intro = '红先黑后。先送两枚兵卒抵达对方河岸再向前一格的目标线即胜，也可将死或困毙对方。';
        rows.unshift([
            '双兵突破',
            '过河后再前进一步，红兵从横线 5 进至 6，黑卒从横线 4 进至 3。每枚只计一次，沿线横移不加分，兵卒被吃后已得分保留。冲线也必须先解将。'
        ]);
    } else if (id === 'chess' && variant === 'summit') {
        intro = '白先。王合法踏上中心四格 d4、e4、d5、e5 中任意一格立即获胜。也可以照常将死对方。';
        rows.unshift([
            '争夺王丘',
            '王不能踏入受攻格。即使只剩双王也要继续争夺中心，未被将军但无棋可动、三次重复或五十回合无兵动与吃子判和。'
        ]);
    } else if (id === 'xiangqi' && variant === 'covered') {
        intro =
            '红先。将帅明置，其余棋子在己方随机暗置。深色棋上写的是借用的走法，首次移动落定后揭示真身，之后按真身走。将死或困毙获胜。';
        rows[0] = [
            '借位与明子',
            '暗仕限九宫，暗相不过河。揭明后士可出宫斜走一格，象可过河走田，仍不能塞象眼。兵卒按所在位置判断过河，绝不后退。将帅不能出宫或照面。'
        ];
        rows.push([
            '暗获',
            '吃掉未揭开的棋子时，仅吃子方可见其身份。双方的提示和电脑都按已知子力估计，无法查看暗子的真身。'
        ]);
        rows.push(['和棋', '同一局面及行棋方出现三次，或连续 120 手没有揭子和吃子，判和。']);
    } else if (id === 'xiangqi' && variant === 'odds') {
        const odds = oddsPieces[setup.odds] ?? oddsPieces.knight;
        rows.unshift([
            '让子',
            '开局从' +
                (setup.give ? '你' : '电脑') +
                '的一侧移除' +
                odds.label +
                '。让子不改变红先黑后的顺序。'
        ]);
    } else if (id === 'chess' && variant === 'checks') {
        intro =
            '白先。累计将军三次立即获胜，也可以直接将死。每手最多记一次，双将、升变将军、易位将军都算一次。';
        rows.unshift([
            '应将与和局',
            '即使只差一将也必须先解将。只剩两王、无子可动但未被将军、五十回合无吃子及兵移动，或含将军次数在内的同一局面出现三次，判为和棋。单马、单象仍可争胜。'
        ]);
    } else if (id === 'chess' && variant === 'timed') {
        const { minutes, bonus } = timeControls[setup.clock] ?? timeControls.quick;
        rows.unshift([
            '双钟限时',
            '每方 ' +
                minutes +
                ' 分钟，走完一步加 ' +
                bonus +
                ' 秒。提示、托管和电脑思考都会用时。暂停、切到后台或打开弹窗时停钟，悔棋恢复该步前的棋钟。超时判负，若对方只剩王，或双方仅有两王和一枚轻子，则判和。'
        ]);
    }
    return { intro, rows };
}
