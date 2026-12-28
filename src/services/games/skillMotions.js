const { PI, sin, cos } = Math;
const TAU = 2 * PI;

// 起止速度都为零。用各自的时间窗串起蓄势、发力和余势，支持跳帧和任意时间采样。
function beat(t, from, to) {
    const u = Math.max(0, Math.min(1, (t - from) / (to - from)));
    return u * u * (3 - 2 * u);
}

function pulse(t, from, to) {
    return sin(PI * beat(t, from, to));
}

function stance(actor, x, y, z, roll, size = 1, yaw = 0, pitch = 0) {
    actor.position.set(x, y, z);
    actor.rotation.set(pitch, yaw, roll);
    actor.scale.setScalar(size);
}

// 道具围绕握柄或扇轴转动。给定的是轴在道具局部坐标的位置。
function pivot(actor, x, y, z, roll, size, gripX, gripY) {
    stance(
        actor,
        x - size * (gripX * cos(roll) - gripY * sin(roll)),
        y - size * (gripX * sin(roll) + gripY * cos(roll)),
        z,
        roll,
        size
    );
}

export const skillMotions = {
    弦鸣(actor, i, t) {
        const pull = beat(t, 0.03, 0.34);
        if (!i) {
            stance(actor, -0.42 - 0.2 * pull, 0, -0.09, -0.06 * pull);
            actor.scale.x *= 1 + 0.22 * pulse(t, 0, 0.57);
            return;
        }
        const shoot = beat(t, 0.24 + i * 0.1, 0.6 + i * 0.1);
        const side = i === 1 ? 1 : -1;
        stance(
            actor,
            -0.26 - 0.6 * pull + 2.15 * shoot,
            side * (0.12 + 0.36 * shoot),
            0.16 + i * 0.09,
            side * 0.14,
            0.72
        );
    },

    筹边(actor, i, t) {
        if (!i) {
            stance(actor, 0, -0.16, -0.35, -0.08, 0.93);
            actor.scale.x *= 0.16 + 1.15 * beat(t, 0, 0.43);
            return;
        }
        const side = i === 1 ? -1 : 1;
        const choose = beat(t, 0.48, 0.9);
        const reveal = beat(t, 0.08 * i, 0.52);
        stance(
            actor,
            side * 0.68 * reveal,
            0.22 + 0.4 * side * choose,
            0.28 + 0.14 * side * choose,
            -0.19 * side,
            0.5 + 0.14 * side * choose,
            PI * (1 - reveal)
        );
    },

    断辎(actor, i, t) {
        const cut = beat(t, 0.21, 0.51);
        if (!i) {
            pivot(
                actor,
                -0.79 + 0.38 * cut,
                0.36 - cut,
                0.38,
                0.48 - 1.17 * cut,
                1.07,
                -0.57,
                -0.57
            );
            return;
        }
        const side = i === 1 ? -1 : 1;
        const scatter = beat(t, 0.42, 0.95);
        stance(
            actor,
            side * (0.26 + 0.74 * scatter),
            0.35 * sin(PI * scatter) - 0.45 * scatter,
            -0.08,
            -side * (0.08 + scatter),
            0.58,
            side * PI * scatter
        );
    },

    铁壁(actor, i, t) {
        const rise = beat(t, 0, 0.42);
        const hit = pulse(t, 0.49, 0.81);
        if (i === 1) {
            stance(actor, 0, -0.84 + 0.98 * rise, -0.34 - 0.2 * hit, 0, 1.05);
            return;
        }
        const side = i - 1;
        stance(
            actor,
            side * (1.58 - 0.93 * rise),
            -0.19,
            0.26 - 0.29 * hit,
            -side * 0.05,
            0.73,
            side * (0.89 - 0.54 * rise)
        );
    },

    并锋(actor, i, t) {
        const side = i ? 1 : -1;
        const strike = beat(t, 0.05 + 0.29 * i, 0.54 + 0.29 * i);
        const sweep = sin(PI * strike);
        const roll = 0.8 + side * (1.82 * strike - 0.89);
        pivot(
            actor,
            -side * (0.91 - 0.62 * sweep),
            -0.52 + 0.28 * sweep,
            0.41 * i,
            roll,
            1.07,
            -0.54,
            -0.54
        );
    },

    易粟(actor, i, t) {
        const swap = beat(t, 0.13, 0.82);
        if (i === 2) {
            stance(actor, 0, -0.5 + 0.61 * swap, -0.55, 0.13 * (1 - 2 * swap), 0.82);
            return;
        }
        const angle = PI * (i + swap);
        stance(
            actor,
            0.94 * cos(angle),
            0.69 * sin(angle),
            0.26 + 0.21 * sin(angle),
            0.24 * cos(angle),
            0.64,
            TAU * swap
        );
    },

    聚众(actor, i, t) {
        const side = i - 1;
        const rally = beat(t, 0.22 * Math.abs(side), 0.78);
        if (!side) {
            stance(actor, 0, -0.38 + 0.87 * rally, 0.36, 0, 0.46 + 0.29 * rally, TAU * rally);
            return;
        }
        pivot(
            actor,
            side * 0.7,
            -1.28 + 0.59 * rally,
            -0.24,
            side * (0.68 - 0.88 * rally),
            0.84,
            -0.53,
            -0.75
        );
    },

    归雁(actor, i, t) {
        const soar = beat(t, 0.1, 0.86);
        if (!i) {
            stance(actor, 0, -0.48 + 0.56 * soar, 0.36, 0.18 * (1 - soar), 0.48 + 0.28 * soar);
            return;
        }
        const side = i === 1 ? 1 : -1;
        const arc = sin(PI * soar);
        stance(
            actor,
            side * (1.4 - 0.74 * soar),
            -0.33 + 0.69 * soar + 0.52 * arc,
            -0.24,
            side * PI * soar,
            0.49 + 0.24 * arc
        );
    },

    武圣(actor, i, t) {
        const draw = beat(t, 0, 0.28),
            cut = beat(t, 0.26, 0.57),
            settle = beat(t, 0.56, 0.92);
        const roll = 0.38 + 0.83 * draw - 2.45 * cut + 0.24 * settle;
        pivot(
            actor,
            -0.42 + 0.98 * cut,
            -0.52 + 0.26 * pulse(t, 0.2, 0.65),
            0.12,
            roll,
            1.18,
            -0.65,
            -0.65
        );
    },
    咆哮(actor, i, t) {
        const inhale = pulse(t, 0, 0.36),
            roar = pulse(t, 0.3, 0.77);
        stance(
            actor,
            0,
            -0.16 * inhale + 0.22 * roar,
            0.8 * roar,
            0,
            1.08,
            -0.22 + 0.3 * beat(t, 0.12, 0.55),
            -0.3 * inhale + 0.2 * roar
        );
        actor.scale.y *= 1 - 0.12 * inhale + 0.15 * roar;
    },
    龙胆(actor, i, t) {
        const spin = beat(t, 0.13, 0.69);
        if (!i) stance(actor, -0.51 + 0.42 * spin, 0.06, -0.22, 0.35 - PI * spin, 1.13);
        else
            stance(
                actor,
                0.74 - 0.32 * spin,
                -0.22 + 0.52 * sin(PI * spin),
                0.35,
                -0.2 * sin(PI * spin),
                0.7,
                TAU * spin
            );
    },
    马术(actor, i, t) {
        const run = beat(t, 0.03, 0.93);
        stance(
            actor,
            -1.3 + 2.35 * run,
            0.28 * sin(2 * PI * run) ** 2,
            -0.22 + run * 0.44,
            -0.16 * sin(4 * PI * run),
            1.04
        );
    },
    铁骑(actor, i, t) {
        const leap = pulse(t, 0.12, 0.68),
            land = beat(t, 0.44, 0.67),
            advance = beat(t, 0.08, 0.72);
        const x = -0.86 + advance * 1.35;
        if (!i)
            stance(
                actor,
                x,
                0.67 * leap - 0.18 * pulse(t, 0.59, 0.84),
                0,
                0.36 * leap - 0.19 * land,
                1.02
            );
        else stance(actor, x + 0.38, 0.52 + 0.4 * leap, 0.28, -0.14 - 0.82 * land, 0.86);
    },
    集智(actor, i, t) {
        if (i === 1) return stance(actor, 0, -0.07, 0, 0.12 - 0.19 * beat(t, 0.2, 0.87), 0.94);
        const side = i - 1,
            converge = beat(t, i * 0.08, 0.6 + i * 0.07);
        stance(
            actor,
            side * (1.6 - 1.04 * converge),
            0.65 - converge * 0.5 + sin(PI * converge) * 0.38,
            0.31,
            side * converge * 0.85,
            0.43 - converge * 0.1
        );
    },
    奇才(actor, i, t) {
        const cast = beat(t, 0.26, 0.57),
            travel = beat(t, 0.36, 0.87);
        if (!i)
            pivot(
                actor,
                -0.8,
                -0.46,
                0,
                0.55 * pulse(t, 0, 0.38) - 0.64 * cast,
                0.91,
                -0.64,
                -0.64
            );
        else
            stance(
                actor,
                -0.2 + 1.65 * travel,
                0.46 + 0.46 * sin(PI * travel),
                0.32,
                -2 * travel,
                0.26 + travel * 0.19
            );
    },
    苦肉(actor, i, t) {
        const side = i ? 1 : -1,
            crack = beat(t, 0.34, 0.51),
            fall = beat(t, 0.49, 0.94);
        stance(
            actor,
            side * (0.24 + 0.68 * crack + 0.22 * fall),
            0.28 * crack - 0.65 * fall,
            side * 0.16 * crack,
            side * (-0.15 - 0.52 * crack - 0.29 * fall),
            0.89
        );
    },
    急救(actor, i, t) {
        const lift = beat(t, 0.07, 0.76);
        stance(
            actor,
            0.17 * sin(PI * lift),
            -0.78 + 1.03 * lift,
            0.22 * lift,
            -0.23 + lift * 0.32,
            0.64 + lift * 0.43,
            -0.49 + 0.69 * lift
        );
    },
    青囊(actor, i, t) {
        const open = pulse(t, 0.14, 0.61),
            drift = beat(t, 0.32, 0.92);
        if (!i) {
            stance(actor, -0.15, -0.22, 0, -0.24 * open, 0.95);
            actor.scale.x *= 1 + 0.14 * open;
        } else
            stance(
                actor,
                -0.06 + 0.85 * drift,
                0.14 + 0.86 * drift,
                0.22,
                -0.72 * sin(PI * drift),
                0.14 + 0.32 * drift,
                0.7 * sin(TAU * drift)
            );
    },
    英姿(actor, i, t) {
        const spread = beat(t, 0.08 + i * 0.055, 0.51 + i * 0.054);
        const sway = pulse(t, 0.42 + i * 0.035, 0.83 + i * 0.023);
        const tilt = (i - 2) * 0.51 * spread + 0.12 * sway + 0.21 * (1 - spread);
        pivot(actor, 0, -0.99, i * 0.065, tilt, 1.02, 0, -1.02);
    },
    反间(actor, i, t) {
        const reveal = beat(t, 0.38, 0.73);
        if (!i)
            stance(
                actor,
                -0.54 * reveal,
                0.05 + 0.14 * pulse(t, 0.24, 0.84),
                0.38,
                0.36 * reveal,
                0.94,
                PI * reveal
            );
        else
            stance(
                actor,
                0.13 + reveal * 0.78,
                -0.19 + reveal * 0.44,
                -0.42 + 0.51 * reveal,
                -0.54 * reveal,
                0.74
            );
    },
    枭姬(actor, i, t) {
        const draw = beat(t, 0.03, 0.44),
            release = beat(t, 0.44, 0.64);
        if (!i) {
            stance(actor, -0.72, 0, 0, -0.1 + 0.16 * pulse(t, 0.44, 0.75), 0.92);
            actor.scale.x *= 1 - 0.19 * (draw - release);
        } else
            stance(
                actor,
                -0.54 - 0.42 * draw + 2.38 * release,
                0.02 + release * 0.16,
                0.32,
                0.08 * release,
                0.78
            );
    },
    结姻(actor, i, t) {
        const side = i ? 1 : -1,
            meet = beat(t, 0.07 + i * 0.07, 0.76);
        stance(
            actor,
            side * (1.48 - 1.09 * meet),
            0.45 * sin(PI * meet) - 0.22 * side * meet,
            0.2 * side,
            -side * 0.35 * meet,
            0.76
        );
    },
    仁德(actor, i, t) {
        if (i === 2) {
            const heal = beat(t, 0.51, 0.88);
            return stance(actor, 0, -0.28 + heal * 0.6, 0.2, -0.12 * heal, 0.04 + heal * 0.65);
        }
        const side = i ? 1 : -1,
            give = beat(t, 0.02 + i * 0.2, 0.52 + i * 0.17);
        stance(
            actor,
            side * (0.12 + 1.15 * give),
            0.42 * sin(PI * give) - 0.25 * give,
            -0.28 * give,
            -side * 0.3 * give,
            0.68
        );
    },
    激将(actor, i, t) {
        const signal = beat(t, 0.05, 0.42);
        if (!i) stance(actor, -0.58, -0.71 + signal * 0.91, 0, 0.14 * pulse(t, 0.29, 0.79), 1.02);
        else {
            const answer = beat(t, 0.42, 0.8);
            stance(actor, 0.62, -0.85 + 0.97 * answer, -0.2, 0.39 - 0.58 * answer, 0.78);
        }
    },
    观星(actor, i, t) {
        const a = (TAU * i) / 5 + 2.6 * t,
            gather = beat(t, 0, 0.41);
        const radius = 0.56 + gather * 0.91;
        stance(
            actor,
            radius * cos(a),
            0.55 * sin(a) + 0.16 * cos(2 * a),
            0.94 * sin(a),
            -0.34 * a,
            0.43 + 0.04 * sin(a)
        );
    },
    空城(actor, i, t) {
        const appear = beat(t, 0.04, 0.73);
        stance(
            actor,
            0,
            -0.69 + appear * 0.74,
            -0.23,
            0,
            0.94 + 0.15 * appear,
            -0.53 * (1 - appear)
        );
    },
    奸雄(actor, i, t) {
        const seize = beat(t, 0.18, 0.68);
        if (!i) stance(actor, 0, 0.26 + 0.22 * pulse(t, 0.48, 0.91), 0.32, 0.09 - 0.12 * seize, 1);
        else
            stance(
                actor,
                1.44 - 1.4 * seize,
                -0.55 + 0.4 * sin(PI * seize),
                -0.4,
                -0.73 + 0.76 * seize,
                0.72 - 0.28 * seize
            );
    },
    护驾(actor, i, t) {
        const side = i - 1,
            lock = beat(t, 0.05 + Math.abs(side) * 0.17, 0.6 + Math.abs(side) * 0.11);
        stance(
            actor,
            side * (1.45 - 0.57 * lock),
            -0.7 + lock * (side ? 0.72 : 0.95),
            0.28 - 0.42 * Math.abs(side),
            -side * (1 - lock) * 0.54,
            0.81,
            -side * 0.52 * lock
        );
    },
    反馈(actor, i, t) {
        const reach = beat(t, 0.05, 0.37),
            pull = beat(t, 0.41, 0.81);
        if (i)
            stance(
                actor,
                -0.77 + 0.85 * reach - pull * 0.81,
                0.15 * sin(PI * pull),
                0.25,
                -0.7 * reach + 0.57 * pull,
                0.82
            );
        else
            stance(
                actor,
                0.98 - pull * 0.98,
                -0.06 + 0.27 * sin(PI * pull),
                0,
                -0.21 + 0.48 * pull,
                0.7
            );
    },
    鬼才(actor, i, t) {
        const swap = beat(t, 0.26, 0.66),
            side = i ? 1 : -1;
        stance(
            actor,
            side * (1.02 - swap * 1.7),
            side * sin(PI * swap) * 0.55,
            side * (0.32 - 0.68 * swap),
            side * 0.23 * sin(PI * swap),
            0.83,
            side * PI * swap
        );
    },
    刚烈(actor, i, t) {
        const ignite = beat(t, 0.16, 0.46),
            cool = beat(t, 0.51, 0.95);
        stance(
            actor,
            0.1 * sin(2 * PI * t),
            -0.32 + 0.47 * ignite,
            0,
            0.11 * sin(3 * PI * t),
            0.66 + 0.55 * ignite - 0.14 * cool
        );
        actor.scale.y *= 1 + 0.3 * pulse(t, 0.13, 0.59);
    },
    突袭(actor, i, t) {
        const lunge = beat(t, 0.15, 0.4),
            retreat = beat(t, 0.45, 0.84);
        if (!i)
            stance(
                actor,
                -1.25 + 1.71 * lunge - 1.39 * retreat,
                0.21 + 0.24 * sin(PI * lunge),
                0.43,
                -0.7 * lunge + 0.18 * retreat,
                0.7
            );
        else
            stance(
                actor,
                0.85 - retreat * 1.14,
                -0.12 + 0.32 * sin(PI * retreat),
                0.11,
                -0.44 * retreat,
                0.63
            );
    },
    裸衣(actor, i, t) {
        const discard = beat(t, 0.18, 0.68),
            draw = beat(t, 0.39, 0.83);
        if (!i)
            stance(
                actor,
                -0.99 * discard,
                0.44 * sin(PI * discard) - 0.45 * discard,
                0.29 - 0.72 * discard,
                1.04 * discard,
                0.95 - 0.31 * discard
            );
        else
            stance(
                actor,
                0.28 + 0.33 * draw,
                -0.56 + 0.85 * draw,
                0.34 * draw,
                0.55 - 0.67 * draw,
                0.78 + 0.23 * draw
            );
    },
    天妒(actor, i, t) {
        const drop = beat(t, 0.08, 0.52),
            catchCard = pulse(t, 0.46, 0.84);
        stance(
            actor,
            0.32 * sin(PI * drop),
            1.07 - 1.18 * drop + 0.15 * catchCard,
            0.25 * drop,
            0.44 * (1 - drop) - 0.1 * catchCard,
            0.86,
            1.13 * (1 - drop)
        );
    },
    遗计(actor, i, t) {
        if (!i) return stance(actor, 0, -0.36, -0.21, 0.18 * pulse(t, 0.08, 0.58), 0.77);
        const side = i === 1 ? -1 : 1,
            send = beat(t, 0.12 + 0.17 * i, 0.56 + 0.14 * i);
        stance(
            actor,
            side * (0.14 + 1.05 * send),
            -0.31 + 0.63 * send + 0.28 * sin(PI * send),
            0.28,
            -side * 0.35 * send,
            0.18 + 0.48 * send
        );
    },
    洛神(actor, i, t) {
        if (!i) return stance(actor, -0.38, 0.39 + 0.12 * sin(PI * t), -0.48, -0.1 + 0.24 * t, 0.9);
        const emerge = beat(t, 0.04 + i * 0.13, 0.53 + i * 0.17);
        stance(
            actor,
            -0.3 + i * 0.63 + 0.23 * sin(TAU * emerge),
            -0.73 + 0.98 * emerge,
            i * 0.21,
            -0.21 * sin(TAU * emerge),
            0.59,
            PI * (1 - emerge)
        );
    },
    倾国(actor, i, t) {
        const veil = beat(t, 0.19, 0.72);
        if (!i)
            stance(
                actor,
                -0.63 * veil,
                0.13 + 0.34 * sin(PI * veil),
                0.44 - 0.4 * veil,
                -1.32 * veil,
                0.99 - 0.39 * veil
            );
        else
            stance(
                actor,
                0.53 - 0.22 * veil,
                -0.21 + 0.28 * veil,
                -0.5 + 0.8 * veil,
                0.18 * (1 - veil),
                0.56 + 0.4 * veil,
                1.45 * (1 - veil)
            );
    },
    制衡(actor, i, t) {
        const balance =
            0.36 * pulse(t, 0.03, 0.49) - 0.19 * pulse(t, 0.41, 0.75) + 0.07 * pulse(t, 0.7, 0.94);
        if (!i) return stance(actor, 0, 0.16, 0, balance, 1.02);
        const arm = i === 1 ? -0.86 : 0.86;
        stance(actor, arm * cos(balance), -0.42 + arm * sin(balance), 0.34, -0.48 * balance, 0.39);
    },
    救援(actor, i, t) {
        const guard = beat(t, 0.02, 0.46),
            recover = beat(t, 0.35, 0.83);
        if (i) stance(actor, 0.41, -0.66 + 0.69 * guard, -0.21, 0.17 * (1 - guard), 1.01);
        else
            stance(
                actor,
                -1.26 + recover * 0.89,
                0.51 * sin(PI * recover),
                0.48,
                -0.28 + 0.47 * recover,
                0.65
            );
    },
    奇袭(actor, i, t) {
        const slash = beat(t, 0.2, 0.51),
            tear = beat(t, 0.44, 0.87);
        if (!i)
            pivot(
                actor,
                -0.6 + 0.94 * slash,
                -0.33,
                0.34,
                0.71 - 1.75 * slash + 0.22 * tear,
                0.84,
                -0.48,
                -0.48
            );
        else
            stance(
                actor,
                0.64 + 0.52 * tear,
                0.11 - 0.58 * tear + 0.34 * sin(PI * tear),
                -0.18,
                -1.03 * tear,
                0.8
            );
    },
    克己(actor, i, t) {
        const align = beat(t, 0.02, 0.36),
            slide = beat(t, 0.3, 0.88);
        if (!i)
            stance(
                actor,
                0.85 - 0.83 * slide,
                0.84 - 0.81 * slide,
                -0.12,
                0.26 * (1 - align),
                0.87
            );
        else stance(actor, -0.04, -0.06, 0.22, 0, 0.98);
    },
    国色(actor, i, t) {
        const stamp = beat(t, 0.18, 0.48),
            release = beat(t, 0.55, 0.87);
        if (!i)
            stance(
                actor,
                -0.88 + 0.94 * stamp - 0.66 * release,
                0.53 - 0.41 * stamp,
                0.76 - 0.44 * stamp,
                -0.38 * (1 - stamp),
                0.63 - 0.2 * release
            );
        else stance(actor, 0.16, -0.1 * pulse(t, 0.42, 0.63), 0, -0.07, 0.96);
    },
    流离(actor, i, t) {
        const approach = beat(t, 0.02, 0.44),
            deflect = beat(t, 0.43, 0.85);
        if (!i)
            stance(
                actor,
                -1.48 + 1.55 * approach + 1.1 * deflect,
                -0.42 + 0.99 * deflect,
                0.3,
                0.78 * deflect,
                0.68
            );
        else pivot(actor, 0.45, -0.77, 0, 0.61 - 1.02 * beat(t, 0.29, 0.56), 0.72, 0, -0.9);
    },
    谦逊(actor, i, t) {
        const shelter = beat(t, 0.16, 0.84);
        if (!i) stance(actor, 0, 0.61 - 0.2 * shelter, 0.17, 0, 0.98);
        else
            stance(
                actor,
                -1.22 + 1.19 * shelter,
                -0.5 + 0.2 * shelter,
                -0.34,
                0.3 * (1 - shelter),
                0.54
            );
    },
    连营(actor, i, t) {
        const pitch = beat(t, 0.03 + i * 0.19, 0.44 + i * 0.19);
        const x = [-0.99, 0.25, 0.96][i];
        stance(
            actor,
            x,
            -0.48 + (i === 2 ? 1 : 0.36) * pitch,
            i * -0.22,
            (1 - pitch) * -0.44,
            0.7,
            (1 - pitch) * 0.51
        );
        actor.scale.y *= 0.18 + 0.82 * pitch;
    },
    无双(actor, i, t) {
        const side = i ? 1 : -1,
            strike = beat(t, 0.22 + i * 0.16, 0.52 + i * 0.16);
        const recoil = beat(t, 0.56 + i * 0.1, 0.88 + i * 0.06);
        const roll = PI / 4 + side * (-1.05 + 2.29 * strike - 0.36 * recoil);
        pivot(actor, side * 0.77, -0.54, i * 0.32, roll, 0.94, -0.53, -0.53);
    },
    离间(actor, i, t) {
        const side = i ? 1 : -1,
            clash = beat(t, 0.17, 0.48),
            rebound = beat(t, 0.48, 0.82);
        const roll = PI / 4 + side * (-0.3 + 1.04 * clash - 0.74 * rebound);
        pivot(
            actor,
            side * (1.16 - 0.55 * clash + 0.24 * rebound),
            -0.61,
            side * 0.1,
            roll,
            0.9,
            -0.55,
            -0.55
        );
    },
    闭月(actor, i, t) {
        const rise = beat(t, 0.03, 0.9);
        if (!i)
            stance(actor, -0.56 + 0.65 * rise, -0.55 + 1.13 * rise, 0, -0.42 + 0.69 * rise, 0.98);
        else
            stance(
                actor,
                0.79 - 0.3 * rise,
                0.68 - 0.22 * rise,
                -0.38,
                -0.33 * rise,
                0.42 - 0.33 * rise
            );
    }
};
