import test from 'node:test';
import assert from 'node:assert/strict';

import { trials } from '../src/config/maker/tasks.js';
import { challenges } from '../src/config/maker/catalog.js';
import { labTasks } from '../src/config/maker/labTasks.js';
import { boxNets, siteTasks } from '../src/config/maker/siteTasks.js';
import { townTasks } from '../src/config/maker/townTasks.js';
import {
    actTrial,
    flowPath,
    gearTurns,
    trialGoal,
    startTrial,
    fewestPours
} from '../src/utils/learning/maker/trial.js';
import { beam, shift, imageScale } from '../src/utils/learning/maker/optics.js';
import { queues, rideBus, dispatch, wheelPoint } from '../src/utils/learning/maker/transit.js';
import { netKey, paperFaces } from '../src/utils/learning/maker/paperFold.js';
import { period, swingRun, experimentResult } from '../src/utils/learning/maker/experiment.js';
import { jetDistance } from '../src/utils/learning/maker/hydraulics.js';
import { boxFaces } from '../src/utils/learning/maker/structures.js';

// 每关一条实际操作路线，验证修改关卡后仍然可解。下标对应操作按钮或格子。
const solutions = {
    bee: [
        [0, 3],
        [1, 4],
        [0, 3, 1, 4],
        [1, 4, 2, 5],
        [2, 5, 0, 3, 1, 4],
        [1, 4, 0, 3, 2, 5]
    ],
    wind: [[1], [3], [0, 2], [2, 1], [3, 1, 0], [0, 0, 1, 0, 0]],
    rain: [
        [1, 1, 1],
        [1, 1, 1, 1, 1],
        [2, 2, 2, 1],
        [3, 3, 1, 1],
        [-1, -1, -1, -1, -1],
        [5, 5, 1]
    ],
    moon: [
        [1, 1, 1, 1, 0],
        [1, 0],
        [1, 1, 1, 0],
        [1, 1, 1, 0],
        [1, 1, 1, 0],
        [1, 1, 1, 1, 0]
    ],
    leaf: [
        [0, 2, 3, 4],
        [0, 2, 3, 4, 5, 6],
        [0, 3, 4, 6, 7, 8, 9],
        [0, 3, 4, 5, 6, 7, 9, 10, 11, 12],
        [0, 3, 4, 6, 8, 9, 10, 11, 12, 13],
        [0, 3, 4, 5, 6, 7, 9, 11, 12, 13, 15]
    ],
    pipe: [
        [0, 1],
        [0, 1, 1, 4, 5],
        [0, 0, 0, 4, 1, 1, 1, 2, 2, 6, 7],
        [0, 5, 5, 5, 6, 6, 6, 10],
        [0, 0, 0, 4, 8, 8, 9, 9, 9, 1, 1, 1, 2, 2, 2, 6, 11, 11, 11],
        [0, 1, 1, 6, 5, 5, 5, 10, 10, 10, 12, 12, 12, 2, 2, 2, 3, 4, 14, 14, 14]
    ],
    jug: [[2, 2], [3, 3, 1], [-1], [4, 1, 1], [4, 1, 1, 1], [-1, -1, -1, -1, -1]],
    gear: [[0], [1, 0], [0], [2, 0], [1, 0], [1, 2, 0]],
    pack: [
        [0, 3],
        [-1, 0, 1, 2],
        [0, 4, -1, 3],
        [0, 4, 8, 10],
        [0, -1, 3, 4, 5, 6],
        [0, 5, 10, -1, 4, 8]
    ],
    route: [
        [4, 1, 2],
        [3, 0, 1, 2],
        [9, 10, 11, 7, 3],
        [4, 0, 1, 2, 6, 10, 6, 2, 3],
        [5, 0, 1, 2, 3, 8, 13, 8, 3, 4],
        [10, 5, 0, 1, 2, 3, 8, 13, 18, 13, 8, 3, 4]
    ],
    mirror: [
        [1, 'run'],
        [-1, -1, 'run'],
        [1, 1, 1, 1, 'run', -1, -1, -1, 'run'],
        [-1, -1, 'run', -1, -1, -1, 'run'],
        [1, 1, 1, 1, 1, 1, 'run', -1, -1, -1, 'run', 1, 1, 'run'],
        [-1, -1, -1, -1, 'run', 1, 1, 1, 1, 1, 'run', 1, 1, 1, 'run']
    ],
    filter: [
        [1, 'run'],
        [3, 'run'],
        [3, 6, 'run', 3, 5, 'run'],
        [1, 'run', 4, 'run'],
        [3, 5, 'run', 3, 'run', 3, 6, 'run'],
        [5, 'run', 3, 5, 'run', 5, 'run']
    ],
    glide: [
        [0, 'run'],
        [1, 'run'],
        [1, 'run', 0, 'run'],
        [1, 1, 'run', 1, 'run'],
        [0, 0, 0, 'run', 0, 0, 1, 1, 'run', 0, 'run'],
        [0, 0, 1, 'run', 0, 1, 'run', 0, 0, 'run']
    ],
    domino: [
        [2, 'run'],
        [1, 3, 'run'],
        [1, 2, 'run'],
        [1, 2, 4, 'run'],
        [5, 4, 7, 6, 'run'],
        [1, 2, 5, 6, 'run']
    ],
    swing: [
        [-1, -1, 'run'],
        [1, 1, 1, 'run'],
        [-1, -1, 'run', 1, 1, 1, 'run'],
        [1, 'run', 1, 1, 1, 'run'],
        [-1, -1, -1, -1, 'run', 1, 1, 1, 'run'],
        [1, 1, 'run', -1, -1, -1, 'run']
    ],
    runoff: [
        [0, 'run'],
        [0, 1, 2, 'run'],
        [0, 1, 'run', 2, 'run'],
        [0, 1, 2, 3, 'run', 0, 1, 2, 'run'],
        [0, 1, 2, 'run', 0, 1, 'run', 0, 1, 3, 'run'],
        [0, 1, 'run', 2, 3, 'run', 0, 1, 2, 3, 'run']
    ],
    dry: [
        [0, 'run'],
        [0, 0, 'run'],
        [0, 'run', 0, 'run'],
        [0, 1, 1, 'run', 0, 1, 'run'],
        [0, 1, 'run', 0, 0, 1, 'run', 0, 1, 'run'],
        [0, 'run', 0, 1, 1, 'run', 0, 1, 'run']
    ],
    layer: [
        [0, 1, 'run'],
        [1, 2, 0, 'run'],
        [2, 1, 0, 2, 'run'],
        [1, 0, 2, 0, 1, 'run'],
        [2, 0, 1, 2, 1, 'run'],
        [1, 0, 2, 2, 1, 0, 'run']
    ],
    sieve: [
        [1, 'run'],
        [1, 1, 'run'],
        [1, 1, 'run', -1, -1, 'run'],
        [1, 'run', 1, 1, 'run'],
        [1, 1, 'run', 1, 'run', -1, -1, -1, 'run'],
        [1, 1, 1, 'run', -1, -1, 'run', 1, 'run']
    ],
    albedo: [
        [0, 'run'],
        [0, 1, 2, 3, 'run'],
        [0, 1, 'run', 2, 'run'],
        [0, 1, 2, 'run', 0, 1, 2, 'run'],
        [0, 'run', 1, 2, 3, 'run', 0, 1, 'run'],
        [0, 1, 2, 'run', 0, 1, 'run', 0, 1, 3, 'run']
    ],
    rover: [
        [1, 1, 1, 'run'],
        [0, 1, 1, 1, 2, 'run'],
        [1, 1, 0, 0, 1, 'run'],
        [0, 0, 2, 2, 1, 1, 1, 0, 'run'],
        [0, 0, 2, 2, 1, 1, 1, 0, 1, 0, 'run'],
        [0, 0, 1, 1, 1, 2, 0, 0, 1, 'run']
    ],
    eclipse: [
        [0, 1, 'run'],
        [-1, 'run'],
        [1, 1, 'run', 0, 'run'],
        [1, 'run', 0, 1, 1, 'run'],
        [-1, -1, -1, 'run', 0, 'run', 1, 'run'],
        [1, 'run', 1, 1, 1, 'run', 0, 'run', 1, 1, 1, 'run']
    ],
    solar: [
        [0, 1, 'run'],
        [0, 1, 2, 'run'],
        [0, 1, 'run', 0, 'run'],
        [1, 2, 'run', 1, 'run'],
        [1, 'run', 0, 2, 'run', 1, 'run'],
        [1, 2, 'run', 0, 1, 'run', 1, 'run']
    ],
    chute: [
        [1, 'run'],
        [0, 'run'],
        [0, 1, 1, 'run', 1, 'run'],
        [0, 'run', 1, 'run'],
        [0, 1, 'run', 0, 1, 'run', 0, 'run'],
        [0, 1, 1, 'run', 1, 'run', 0, 'run']
    ],
    stars: [
        [4, 5, 6, 2, 'run'],
        [0, 5, 2, 7, 11, 'run'],
        [7, 6, 5, 9, 14, 'run'],
        [15, 13, 5, 2, 3, 11, 'run'],
        [15, 14, 9, 8, 4, 5, 1, 'run'],
        [0, 1, 6, 11, 14, 13, 9, 8, 'run']
    ],
    canal: [
        [0, 1, 0, 'run'],
        [0, 1, 1, 0, 'run'],
        [0, 2, 2, 0, 'run'],
        [2, 2, 0, 1, 1, 0, 'run'],
        [0, 1, 0, 0, 2, 0, 'run'],
        [1, 1, 0, 2, 2, 0, 0, 1, 1, 0, 'run']
    ],
    echo: [
        ['ping', 2, 'run'],
        ['ping', 4, 'run'],
        ['ping', 3, 'run', 'ping', 5, 'run'],
        ['ping', 4, 'run', 'ping', 2, 'run'],
        ['ping', 5, 'run', 'ping', 3, 'run', 'ping', 6, 'run'],
        ['ping', 5, 'run', 'ping', 2, 'run', 'ping', 5, 'run']
    ],
    beacon: [
        [0, 2, 'run'],
        [0, 1, 3, 'run'],
        [0, 3, 'run'],
        [2, 3, 5, 'run'],
        [0, 1, 3, 4, 5, 7, 'run'],
        [0, 2, 3, 5, 'run']
    ],
    cargo: [
        [2, 'run'],
        [-3, 'run'],
        [-1, -2, 'run'],
        [-4, 1, 'run'],
        [-3, 1, 4, 'run'],
        [-2, -4, 4, 'run']
    ],
    drift: [
        [0, 0, 'run'],
        [0, 0, 'run'],
        [0, 0, 1, 1, 'run'],
        [0, 'run'],
        [0, 0, 2, 3, 'run'],
        [0, 0, 1, 1, 4, 4, 'run']
    ],
    cam: [
        [0, 'run'],
        [0, 'run'],
        [1, 'run', 1, 'run'],
        [0, 0, 'run', 1, 'run'],
        [0, 1, 'run', 0, 0, 'run'],
        [0, 0, 0, 'run', 0, 0, 0, 1, 'run', 0, 0, 0, 1, 'run']
    ],
    belt: [
        [2, 'run'],
        [0, 'run'],
        [2, 'run', 2, 'run'],
        [1, 'run', 2, 'run'],
        [0, 1, 2, 'run', 0, 2, 'run', 1, 2, 'run'],
        [1, 2, 'run', 0, 1, 2, 'run', 2, 'run']
    ],
    slider: [
        [1, 1, 'run'],
        [1, 'run', 1, 'run'],
        [0, -1, 'run', 1, 1, 'run'],
        [0, 0, 1, 1, 'run', 1, 'run', 1, 'run'],
        [0, 0, 1, 'run', 0, 1, 1, 'run', 0, 1, 1, 'run'],
        [0, 0, 1, 1, 'run', 0, 0, 1, 1, 'run', 1, 'run', 0, 0, 1, 'run']
    ],
    marble: [
        [0, 'run'],
        [0, 'run'],
        [0, 1, 'run'],
        [0, 'run'],
        [0, 1, 'run'],
        [2, 5, 'run']
    ],
    crane: [
        [0, 2, 'run'],
        [0, 1, 0, 2, 'run'],
        [0, 2, 0, 2, 0, 2, 'run'],
        [0, 1, 0, 1, 1, 2, 1, 2, 'run'],
        [1, 2, 0, 2, 1, 0, 'run'],
        [0, 2, 0, 2, 0, 1, 2, 0, 2, 0, 1, 2, 1, 2, 0, 1, 0, 1, 2, 0, 2, 0, 1, 2, 'run']
    ],
    rosette: [
        [0, 'run'],
        [2, 'run'],
        [0, 0, 'run'],
        [0, 0, 0, 1, 1, 2, 'run'],
        [0, 0, 0, 1, 2, 'run'],
        [0, 0, 0, 1, 2, 'run']
    ],
    tiles: [
        [1, 'run'],
        [1, 1, 3, 3, 'run'],
        [0, 1, 2, 'run'],
        [0, 0, 2, 3, 3, 3, 5, 5, 'run'],
        [1, 1, 1, 2, 4, 5, 6, 6, 7, 8, 8, 8, 'run'],
        [0, 2, 2, 2, 3, 3, 4, 6, 6, 6, 7, 7, 8, 'run']
    ],
    blocks: [
        [2, 2, 'run'],
        [1, 2, 2, 'run'],
        [3, 4, 8, 'run'],
        [1, 3, 3, 3, 8, 8, 'run'],
        [1, 1, 3, 8, 'run'],
        [1, 1, 3, 3, 3, 8, 8, 8, 'run']
    ],
    press: [
        [0, 'run'],
        [2, 'run'],
        [1, 2, 'run'],
        [0, 'right', 'run'],
        [2, 'run'],
        [0, 'right', 'right', 1, 'left', 'left', 2, 'right', 'run']
    ],
    fax: [
        [1, 2, 3, 6, 7, 'run'],
        [0, 1, 2, 7, 8, 9, 11, 12, 13, 'run'],
        [0, 1, 2, 3, 4, 5, 7, 9, 10, 11, 12, 13, 14, 'run'],
        [2, 6, 7, 8, 10, 11, 12, 13, 14, 17, 'run'],
        [1, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 18, 22, 'run'],
        [2, 3, 7, 8, 9, 10, 12, 14, 15, 17, 20, 21, 25, 28, 30, 35, 'run']
    ],
    meadow: [
        [0, 3, 6, 'run'],
        [0, 5, 8, 'run'],
        [1, 6, 'run'],
        [3, 7, 'run'],
        [2, 7, 10, 'run'],
        [3, 5, 9, 11, 'run']
    ],
    prints: [
        [0, 0, 'run'],
        [0, 1, 1, 1, 'run'],
        [0, 0, 1, 1, 1, 'run'],
        [0, 0, 0, 1, 1, 2, 'run'],
        [0, 0, 1, 1, 1, 2, 'run'],
        [0, 1, 1, 1, 2, 3, 3, 'run']
    ],
    beak: [
        [0, 1, 1, 'run'],
        [0, 0, 0, 1, 1, 'run'],
        [0, 0, 1, 1, 1, 2, 'run'],
        [0, 0, 0, 1, 2, 2, 2, 3, 3, 'run'],
        [0, 0, 1, 1, 1, 2, 3, 4, 4, 'run'],
        [0, 0, 0, 1, 1, 2, 2, 2, 3, 4, 4, 5, 'run']
    ],
    leap: [
        [2, 1, 'run'],
        [3, 1, 'run'],
        [2, 3, 'run'],
        [2, 3, 2, 'run'],
        [2, 3, 1, 2, 'run'],
        [3, 2, 1, 3, 'run']
    ],
    flock: [
        [0, 'run'],
        [1, 'run'],
        [0, 'run'],
        [1, 2, 'run'],
        [1, 3, 'run'],
        [1, 2, 'run']
    ],
    weigh: [
        [0, 1, 1, 'run'],
        [0, 1, 1, 'run'],
        [0, 1, 1, 'run'],
        [0, 1, 2, 2, 3, 3, 'run', 'clear', 2, 3, 3, 'run'],
        [0, 1, 2, 3, 3, 4, 4, 5, 5, 'run', 'clear', 6, 7, 7, 'run'],
        [0, 1, 2, 3, 3, 4, 4, 5, 5, 'run', 'clear', 3, 4, 4, 'run']
    ],
    ink: [
        [1, 'run'],
        [2, 'run'],
        [0, 'run'],
        [1, 'run'],
        [2, 'run'],
        [0, 'run']
    ],
    stencil: [
        [0, 0, 'run'],
        [0, 0, 'run'],
        [0, 1, 'run'],
        [0, 0, 1, 'run'],
        [0, 0, 0, 1, 1, 'run'],
        [0, 0, 1, 1, 1, 'run']
    ],
    locate: [
        [1, 'run'],
        [5, 'run'],
        [13, 'run'],
        [6, 'run'],
        [9, 'run'],
        [8, 'run']
    ],
    shelf: [
        [0, 2, 'run'],
        [0, 1, 'run'],
        [0, 2, 1, 3, 'run'],
        [0, 3, 'run'],
        [0, 4, 3, 4, 'run'],
        [0, 2, 1, 4, 2, 4, 'run']
    ],
    jet: [
        [1, 1, 'run'],
        [1, 'run'],
        [-1, -1, 'run'],
        [2, 2, 1, 1, 1, 'run'],
        [2, 2, 1, 'run'],
        [2, 2, 1, 1, 1, 'run']
    ],
    vessel: [
        [0, 'run'],
        [1, 'run'],
        [0, 'run'],
        [0, 2, 'run'],
        [0, 1, 'run'],
        [0, 1, 3, 'run']
    ],
    noria: [
        [0, 'run'],
        [1, 3, 'run'],
        [4, 5, 'run'],
        [1, 2, 3, 'run'],
        [0, 1, 6, 7, 'run'],
        [1, 2, 3, 4, 5, 6, 7, 'run']
    ],
    dew: [
        [1, 2, 'run'],
        [0, 1, 'run'],
        [1, 2, 3, 'run'],
        [3, 0, 3, 0, 'run'],
        [0, 3, 2, 1, 2, 3, 'run'],
        [2, 1, 0, 3, 2, 3, 2, 'run']
    ],
    garden: [
        [0, 'run'],
        [2, 'run'],
        [0, 'run'],
        [0, 1, 'run'],
        [0, 2, 'run'],
        [2, 4, 'run']
    ],
    mason: [
        [1, 'run'],
        [2, 'run'],
        [1, 3, 3, 'run'],
        [2, 'run'],
        [1, 1, 3, 3, 4, 'run'],
        [1, 2, 3, 3, 4, 4, 'run']
    ],
    brace: [
        [0, 'run'],
        [0, 1, 'run'],
        [1, 2, 'run'],
        [1, 4, 5, 'run'],
        [2, 3, 4, 'run'],
        [2, 4, 6, 8, 'run']
    ],
    awning: [
        [1, 'run'],
        [1, 1, 'run'],
        [1, 2, 'run'],
        [1, 1, 2, 2, 'run'],
        [1, 2, 2, 'run'],
        [1, 1, 2, 2, 2, 'run']
    ],
    cube: [
        [11, 'run'],
        [16, 'run'],
        [5, 8, 'run'],
        [5, 8, 11, 'run'],
        [1, 7, 8, 11, 'run'],
        [2, 7, 11, 13, 17, 'run']
    ],
    skyline: [
        [0, 1, 'run'],
        [0, 2, 1, 2, 'run'],
        [0, 1, 1, 3, 2, 3, 'run'],
        [0, 2, 1, 2, 2, 3, 'run'],
        [1, 4, 3, 4, 'run'],
        [0, 3, 2, 4, 'run']
    ],
    pinhole: [
        [2, 'run'],
        [2, 2, 2, 2, 'run'],
        [-1, 2, 2, 'run'],
        [1, 2, 'run'],
        [-1, 2, 2, 2, 2, 'run'],
        [-1, -1, 2, 2, 2, 2, 'run']
    ],
    bend: [
        [1, 'run'],
        [1, 1, 'run'],
        [1, 1, 1, -2, 'run'],
        [1, 2, 2, 3, 'run'],
        [1, 1, 2, 3, 'run'],
        [1, 1, 1, 2, 2, 3, 'run']
    ],
    gel: [
        [0, 'run'],
        [0, 1, 'run'],
        [1, 2, 3, 'run'],
        [0, 2, 4, 5, 'run'],
        [0, 1, 2, 3, 4, 8, 'run'],
        [0, 2, 4, 5, 6, 7, 'run']
    ],
    vista: [
        [2, 'run'],
        [2, 2, 'run'],
        [2, 2, 'run'],
        [2, 'run'],
        [2, 2, 2, 'run'],
        [-1, 2, 2, 2, 'run']
    ],
    reel: [
        [5, 'run'],
        [5, 10, 13, 'run'],
        [6, 11, 14, 'run'],
        [6, 11, 15, 18, 'run'],
        [5, 10, 13, 21, 'run'],
        [6, 11, 14, 22, 26, 'run']
    ],
    spokes: [
        [2, 'run'],
        [2, 2, 'run'],
        [1, 2, 2, 2, 'run'],
        [1, 1, 2, 2, 2, 'run'],
        [1, 1, 1, 2, 2, 2, 2, 'run'],
        [1, 1, 1, 2, 2, 2, 2, 2, 'run']
    ],
    rail: [
        [1, 'run'],
        [0, 'run'],
        [0, 2, 'run'],
        [1, 'run'],
        [0, 2, 'run'],
        [0, 1, 2, 'run']
    ],
    cross: [
        [0, 'run'],
        [1, 2, 'run'],
        [0, 1, 'run'],
        [0, 2, 3, 'run'],
        [0, 2, 4, 'run'],
        [0, 1, 2, 5, 'run']
    ],
    bus: [
        [0, 1, 'run'],
        [0, 1, 2, 'run'],
        [0, 0, 1, 2, 2, 'run'],
        [0, 1, 1, 2, 2, 3, 3, 'run'],
        [0, 1, 1, 3, 3, 3, 4, 4, 'run'],
        [0, 1, 1, 2, 2, 2, 3, 4, 4, 4, 5, 5, 5, 'run']
    ],
    metro: [
        [1, 3, 'run'],
        [2, 3, 'run'],
        [1, 2, 3, 'run'],
        [2, 1, 3, 'run'],
        [1, 2, 3, 'run'],
        [2, 1, 3, 4, 5, 'run']
    ]
};

test('探索岛 420 关和实践项目一一对应，每关都能从初始状态完成', () => {
    assert.equal(challenges.length, 420);
    assert.deepEqual(Object.keys(trials), Object.keys(solutions));
    for (const [kind, rows] of Object.entries(trials)) {
        const lessons = challenges.filter((v) => v.group.id === kind);
        assert.equal(rows.length, 6);
        assert.deepEqual(
            lessons.map((v) => v.trial),
            [0, 1, 2, 3, 4, 5]
        );
        for (const [level, steps] of solutions[kind].entries()) {
            let current = startTrial(kind, level);
            const title = lessons[level].title;
            assert.ok(!current.won, title);
            if (kind === 'pipe')
                assert.ok(!flowPath(current.pipes, rows[level][0]).connected, title);
            for (const move of steps) {
                const goal = trialGoal(kind, level, current);
                assert.ok(goal && !/undefined|NaN/.test(goal), title);
                const previous = structuredClone(current);
                const { state } = actTrial(kind, level, current, move);
                assert.deepEqual(current, previous, title);
                assert.notEqual(current, state, title);
                current = state;
            }
            assert.ok(current.won, title);
            assert.match(trialGoal(kind, level, current), /^★ /, title);
            assert.equal(actTrial(kind, level, current, steps[0]).state, current, title);
        }
    }
});

test('自由实验能重放所有成功方案，不会点亮关卡或覆盖上次读数', () => {
    for (const [kind, rows] of Object.entries(labTasks)) {
        for (const level of rows.keys()) {
            let current = { ...startTrial(kind, level), free: true };
            const steps = solutions[kind][level];
            for (const at of steps) {
                const { state } = actTrial(kind, level, current, at);
                assert.ok(!state.won);
                assert.equal(state.index, 0);
                assert.match(trialGoal(kind, level, state), /自由实验/);
                if (at === 'run') {
                    assert.equal(state.before, current.last);
                    assert.equal(state.runs, current.runs + 1);
                } else assert.equal(state.last, current.last);
                current = state;
            }
            assert.equal(current.runs, steps.filter((at) => at === 'run').length);
        }
    }
});

test('自由实验只交换地块位置时，保留两次布局并解释模型读数', () => {
    for (const kind of ['runoff', 'albedo']) {
        let current = { ...startTrial(kind, 0), free: true };
        for (const at of [0, 'run', 0, 1]) current = actTrial(kind, 0, current, at).state;
        const { state, message } = actTrial(kind, 0, current, 'run');
        assert.equal(state.before.value, state.last.value);
        assert.notEqual(state.before.layout, state.last.layout);
        assert.match(message, /换了位置/);
    }
});

function playSequence(kind, level, moves, free = false) {
    let state = { ...startTrial(kind, level), free };
    for (const move of moves) state = actTrial(kind, level, state, move).state;
    return state;
}

test('片场和交通小镇都需要实际操作，每个任务默认不能过关', () => {
    for (const [kind, rows] of Object.entries(townTasks)) {
        for (const level of rows.keys())
            assert.ok(!playSequence(kind, level, ['run']).won, kind + level);
    }
});

test('小孔两侧等比例时影像不变，折射角从法线起算，横移产生相对视差', () => {
    assert.equal(imageScale([4, 2]), imageScale([2, 1]));
    assert.equal(beam([0, 4, 0]).offset, 0);
    const water = beam([3, 2, 0]);
    assert.ok(water.angle < 45 && water.angle > 0);
    assert.ok(beam([3, 2, 1]).offset < water.offset);
    assert.equal(beam([3, 4, 0]).offset, 2 * water.offset);
    assert.deepEqual(shift([2, 3]), { near: 18, far: 6, gap: 12 });
    assert.deepEqual(playSequence('pinhole', 0, [1, -2]).values, [4, 1]);
});

test('三色幕独立叠加，自由放映不检查星位，闯关时不能绕过高度差或改首尾', () => {
    assert.equal(playSequence('gel', 0, [0, 1, 2, 'run'], true).last.label, '白');
    assert.ok(!playSequence('gel', 2, [0, 1, 2, 'run']).won);
    assert.deepEqual(playSequence('reel', 0, [3, 11]).values, [0, 0, 0]);
    const high = playSequence('reel', 1, [10, 'run']);
    assert.ok(!high.won);
    assert.ok(high.last.frames[2].error);
    const free = playSequence('reel', 0, [3, 11, 'run'], true);
    assert.equal(free.last.frames[2].height, 3);
    assert.ok(!free.last.frames.some((f) => f.error));
});

test('滚动半圈时红点升高一个直径，不同轮子可以到同一位置', () => {
    assert.equal(wheelPoint([4, 1]).y, 4);
    assert.ok(Math.abs(wheelPoint([4, 2]).y) < 1e-9);
    assert.equal(wheelPoint([3, 4]).distance, wheelPoint([2, 6]).distance);
});

test('道岔只翻转走过的支线，可以切换模式并且不修改初始开关', () => {
    const d = townTasks.rail[5];
    const v = [0, 1, 1];
    const { frames } = dispatch(d, v);
    assert.deepEqual(
        frames.filter((f) => f.step === 2).map((f) => f.stop),
        [2, 4, 1, 3]
    );
    assert.deepEqual(frames[3].switches, [1, 0, 1]);
    assert.deepEqual(v, [0, 1, 1]);
    assert.equal(playSequence('rail', 5, ['switch', 'run'], true).last.setup, '固定轨道');
    const open = playSequence('rail', 5, ['run'], true);
    assert.ok(!open.last.frames.some((f) => f.error));
    const editing = actTrial('rail', 5, open, 'edit').state;
    assert.equal(editing.show, false);
    assert.deepEqual(editing.values, d.start);
});

test('路口空放不积攒机会，队伍曾超限即使最后清空也不能通过', () => {
    assert.equal(queues(townTasks.cross[0], [0, 1]).frames[0].moved, false);
    const jam = queues({ flow: '双双空空', cap: 1 }, [1, 1, 0, 0]);
    assert.deepEqual(jam.frames.at(-1).waiting, [0, 0]);
    assert.equal(jam.hit, false);
});

test('巴士到站先下后上，满座停止，不能重复送同一人', () => {
    const first = rideBus(townTasks.bus[1], [1, 1, 1]);
    assert.equal(first.frames[2].riders.length, 1);
    assert.equal(first.frames.at(-1).total, 3);
    assert.deepEqual(first.frames.at(-1).riders, []);
    const full = rideBus(townTasks.bus[1], [2, 1, 1]);
    assert.ok(full.frames.at(-1).error);
    assert.equal(full.frames.at(-1).total, 2);
});

test('地铁看总用时和必经站，旧站可退回，同样快的路线都能过关', () => {
    assert.ok(playSequence('metro', 5, [1, 3, 4, 5, 'run']).won);
    assert.ok(!playSequence('metro', 4, [1, 3, 'run']).won);
    assert.deepEqual(playSequence('metro', 5, [5, 1, 2, 1]).values, [0, 1]);
});

test('水力和建筑都需要孩子操作，初始摆法不能直接通关', () => {
    for (const [kind, tasks] of Object.entries(siteTasks)) {
        for (const level of tasks.keys())
            assert.ok(!playSequence(kind, level, ['run']).won, kind + level);
    }
});

test('喷泉上下对称孔的射程相同，连通杯在每一帧都保留原有水量', () => {
    assert.equal(jetDistance(8, 2), jetDistance(8, 6));
    assert.equal(jetDistance(8, 4), 8);
    assert.deepEqual(playSequence('jet', 0, [2, -1]).values, [6, 1]);
    const trial = playSequence('vessel', 2, [0, 'run']);
    for (const {
        levels: [a, b, c]
    } of trial.last.frames) {
        assert.equal(a + 2 * b, 12);
        assert.equal(c, 7);
    }
    assert.deepEqual(trial.last.frames.at(-1).levels, [4, 4, 7]);
});

test('筒车按到达顶点的顺序收水，一圈回到起点。桶满后才浇花，溢出的水不能留到明天', () => {
    const lift = playSequence('noria', 1, [1, 3, 'run']).last.frames;
    assert.deepEqual(
        lift.slice(0, -1).map((f) => f.bucket),
        [0, 3, 2, 1]
    );
    assert.equal(lift.at(-1).tick, 4);
    assert.equal(lift.at(-1).total, 2);
    const early = playSequence('garden', 1, [0, 'run']);
    assert.equal(early.last.frames[1].stored, 4);
    assert.equal(early.last.frames.at(-1).error, true);
    assert.equal(early.last.frames.at(-1).day, 2);
    assert.ok(playSequence('garden', 1, [2, 'run']).won);
});

test('水珠不能穿过石头，合并后每一帧的水量都相等，移除指令不改动别的步骤', () => {
    const run = playSequence('dew', 5, [1, 0, 2, -2, 'run']);
    assert.deepEqual(run.values, [1, 2]);
    assert.ok(run.last.frames[1].points.some((point) => point.pos === 1));
    for (const frame of run.last.frames)
        assert.equal(
            frame.points.reduce((n, p) => n + p.size, 0),
            5
        );
    assert.deepEqual(playSequence('dew', 0, [8, -1]).values, []);
});

test('两根对角撑虽覆盖所有行列，仍能变形。固定砖、窗格和固定撑不能移动', () => {
    const separated = playSequence('brace', 2, [3, 'run']);
    assert.ok(!separated.won);
    assert.ok(playSequence('brace', 2, [3, 1, 'run']).won);
    assert.deepEqual(playSequence('brace', 3, [0, 2]).values, [1, 0, 0, 0, 0, 0]);
    assert.deepEqual(playSequence('mason', 0, [0]).values, [0, 0]);
});

test('街景只检查两端的可见数，也接受和示范不同的楼序', () => {
    const alternative = playSequence('skyline', 5, [0, 3, 1, 2, 2, 4, 'run']);
    assert.notDeepEqual(alternative.values, siteTasks.skyline[5].plan);
    assert.ok(alternative.won);
});

test('折纸排除断开和叠面，折起后每个面的朝向、中心点与判题结果相符', () => {
    const fold = (cells) => playSequence('cube', 5, ['clear', ...cells, 'run'], true);
    assert.ok(!fold([0, 1, 2, 3, 4, 24]).show);
    assert.equal(fold([0, 1, 2, 5, 6, 7]).last.hit, false);
    for (const { id, cells } of boxNets) {
        const state = fold(cells);
        assert.equal(state.last.hit, true);
        const faces = boxFaces(state.values);
        assert.equal(netKey(faces), id);
        for (const face of paperFaces(faces, 90)) {
            face.axes[2].forEach((normal, i) => {
                assert.ok(Math.abs(face.n[i] - normal) < 1e-9);
                const center = (normal - (i === 2 ? 1 : 0)) / 2;
                assert.ok(Math.abs(face.center[i] - center) < 1e-9);
            });
        }
    }
});

test('遍历所有相连的六格纸样，平移、旋转与镜像去重后恰好是图鉴的十一幅', () => {
    const keys = new Set();
    const seen = new Set();
    const chosen = Array(25).fill(0);
    function grow(pos, size) {
        if (pos < 0 || pos >= chosen.length || chosen[pos]) return;
        chosen[pos] = 1;
        const pattern = chosen.join('');
        if (!seen.has(pattern)) {
            seen.add(pattern);
            if (size === 6) {
                const faces = boxFaces(chosen);
                if (faces.every((f) => !f.duplicate)) keys.add(netKey(faces));
            } else {
                for (const [cell, on] of chosen.entries()) {
                    if (!on) continue;
                    if (cell % 5 > 0) grow(cell - 1, size + 1);
                    if (cell % 5 < 4) grow(cell + 1, size + 1);
                    grow(cell - 5, size + 1);
                    grow(cell + 5, size + 1);
                }
            }
        }
        chosen[pos] = 0;
    }
    for (let pos = 0; pos < 25; pos++) grow(pos, 1);
    assert.equal(keys.size, 11);
    assert.deepEqual(
        [...keys].sort(),
        boxNets.map((net) => net.id)
    );
});

test('花圃须找全且不误圈，换花丛只影响自由实验', () => {
    const extra = playSequence('meadow', 0, [0, 1, 3, 6, 'run']);
    assert.ok(!extra.won);
    assert.ok(extra.last.frames.some((frame) => frame.at === 1 && frame.error));
    assert.ok(actTrial('meadow', 0, extra, 1).state.values[1] === 0);
    assert.equal(actTrial('meadow', 0, extra, 'shuffle').state, extra);
    const another = playSequence('meadow', 0, [2, 'shuffle'], true);
    assert.ok(another.shift);
    assert.ok(another.values.every((v) => !v));
    assert.ok(!playSequence('prints', 3, ['run']).won);
    assert.ok(playSequence('beak', 0, [1, 'run']).last.frames[0].error);
});

test('纸蛙不能停在水上，跳过花也不能通关。候鸟先飞再补且不能超出容量', () => {
    const frog = startTrial('leap', 1);
    assert.equal(actTrial('leap', 1, frog, 1).state, frog);
    assert.ok(!playSequence('leap', 0, [3, 'run']).won);
    const bird = playSequence('flock', 2, [1, 'run']);
    assert.ok(!bird.won);
    assert.equal(bird.last.frames.at(-1).pos, 1);
    assert.match(bird.last.frames.at(-1).text, /还差 1 格/);
    const capped = playSequence('flock', 4, [0, 'run'], true);
    assert.equal(capped.last.frames[2].fuel, 6);
    assert.match(capped.last.frames[2].text, /停靠 \+1/);
});

test('天平两端等量才计读数，清盘只移走果子，换题清除旧推理', () => {
    const first = playSequence('weigh', 5, [0, 1, 2, 3, 3, 4, 4, 5, 5, 'run']);
    assert.deepEqual(first.last.remaining, [3, 4, 5]);
    const cleared = actTrial('weigh', 5, first, 'clear').state;
    assert.equal(cleared.last, first.last);
    assert.equal(actTrial('weigh', 5, cleared, 'run').state, cleared);
    assert.equal(playSequence('weigh', 4, [0, 1, 2, 2, 'run']).runs, 0);
    assert.equal(actTrial('weigh', 5, first, 'deal').state, first);
    const deal = actTrial('weigh', 5, { ...first, free: true }, 'deal').state;
    assert.notEqual(deal.values.at(-1), first.values.at(-1));
    assert.equal(deal.last, null);
    assert.equal(deal.runs, 0);
    for (let secret = 0; secret < 9; secret++) {
        const state = { ...startTrial('weigh', 5), free: true };
        state.values[9] = secret;
        let next = state;
        for (const action of [0, 1, 2, 3, 3, 4, 4, 5, 5, 'run', 'clear'])
            next = actTrial('weigh', 5, next, action).state;
        const [a, b] = next.last.remaining;
        for (const action of [a, b, b, 'run']) next = actTrial('weigh', 5, next, action).state;
        assert.deepEqual(next.last.remaining, [secret]);
    }
});

test('彩墨逐步展开并保留试色，拼片转一周复原，寻宝和陈列都要核对全部线索', () => {
    const ink = playSequence('ink', 5, [1, 'run', 0, 'run']);
    assert.equal(ink.values[1], 3);
    assert.equal(ink.before.hit, false);
    assert.deepEqual(
        ink.last.frames.map((frame) => frame.water),
        [0, 1, 2, 3, 4, 5, 5]
    );
    const windows = playSequence('stencil', 3, [0, 0, 0, 0, 'run']);
    assert.deepEqual(windows.values, [0, 0]);
    assert.ok(!windows.won);
    for (const [level, data] of trials.locate.entries()) {
        const answers = [];
        for (let i = 0; i < data.width ** 2; i++)
            if (playSequence('locate', level, [i, 'run']).won) answers.push(i);
        assert.deepEqual(answers, [data.spot]);
    }
    assert.equal(playSequence('shelf', 1, [0, 1, 1, 2, 'run']).won, true);
    assert.ok(!playSequence('shelf', 5, ['run']).won);
});

test('火星车在第一处障碍停下，删除错误指令后可重新规划', () => {
    const blocked = playSequence('rover', 1, [1, 0, 'run']);
    const [start, stop] = blocked.last.frames;
    assert.equal(blocked.last.frames.length, 2);
    assert.equal(start.pos, stop.pos);
    assert.match(blocked.last.advice, /石头/);
    assert.ok(!blocked.won);
    let revised = actTrial('rover', 1, blocked, -1).state;
    assert.deepEqual(revised.values, [0]);
    for (const move of [1, 1, 1, 2, 'run']) revised = actTrial('rover', 1, revised, move).state;
    assert.ok(revised.won);
    assert.deepEqual(blocked.values, [1, 0]);
});

test('船闸先开门再过船，调水时两门紧闭，水面不齐不能出闸', () => {
    const { last, won } = playSequence('canal', 0, [0, 1, 0, 'run']);
    assert.ok(won);
    assert.deepEqual(
        last.frames.map((f) => f.pos),
        [0, 0, 1, 1, 1, 1, 2, 2]
    );
    assert.deepEqual(
        last.frames.map((f) => f.gate),
        [null, 0, 0, null, null, 1, 1, null]
    );
    assert.deepEqual(
        last.frames.map((f) => f.step),
        [0, 1, 1, 1, 2, 3, 3, 3]
    );
    const blocked = playSequence('canal', 0, [0, 0, 'run']);
    assert.equal(blocked.last.frames.at(-1).pos, 1);
    assert.match(blocked.last.advice, /第 2 步.*升水/);
    assert.ok(!blocked.won);
});

test('滚珠先核对路线，错过中途星星或滚出轨道都停在第一处错误', () => {
    const missed = playSequence('marble', 2, ['run']);
    assert.ok(!missed.won);
    assert.equal(missed.last.frames.length, 2);
    assert.match(missed.last.advice, /星星/);
    const edge = playSequence('marble', 5, ['run']);
    assert.match(edge.last.advice, /滚出去/);
    assert.equal(edge.last.frames.at(-1).col, 4);
});

test('吊钩只能抓顶箱，放回不计步，满站和抓取中核对都不改变原状态', () => {
    const carry = playSequence('crane', 5, [1]);
    assert.equal(carry.hand, 'D');
    for (const at of [0, 'run']) assert.equal(actTrial('crane', 5, carry, at).state, carry);
    const back = actTrial('crane', 5, carry, 1).state;
    assert.deepEqual(back.values, ['ABC', 'D', '']);
    assert.equal(back.moves ?? 0, 0);
    assert.equal(actTrial('crane', 5, back, 2).state, back);
});

test('积木接受多种正确搭法，并独立检查用料', () => {
    const a = playSequence('blocks', 4, [1, 1, 5, 6, 'run']);
    const b = playSequence('blocks', 4, [1, 1, 3, 8, 'run']);
    assert.ok(a.won && b.won);
    const excess = playSequence('blocks', 4, [1, 1, 3, 8, 4, 'run']);
    assert.match(excess.last.advice, /再省 1 块/);
    assert.ok(!excess.won);
});

test('积木和传真能交换出题，题面固定，换人时恢复底稿，闯关星保持独立', () => {
    for (const [kind, draft, answer] of [
        ['blocks', [0, 3], [1, 2]],
        ['fax', [0, 2, 6], [0, 2, 6]]
    ]) {
        const blank = playSequence(kind, 0, [], true);
        assert.equal(actTrial(kind, 0, blank, 'set').state, blank);
        const shown = playSequence(kind, 0, [...draft, 'set'], true);
        assert.ok(shown.values.every((v) => !v));
        const miss = actTrial(kind, 0, shown, 'run').state;
        assert.ok(!miss.hit);
        const hit = playSequence(kind, 0, [...draft, 'set', 'run', ...answer, 'run'], true);
        assert.ok(hit.hit && !hit.won);
        assert.equal(hit.runs, 2);
        assert.deepEqual(hit.blueprint, shown.blueprint);
        const back = actTrial(kind, 0, hit, 'edit').state;
        assert.equal(back.runs, 0);
        assert.equal(back.blueprint, null);
        assert.deepEqual(back.values, shown.blueprint.original);
    }
});

test('图形自由实验只读作品的特征，交替条纹、套色与四角圆环各自计数', () => {
    const code = playSequence('fax', 0, [0, 2, 'run'], true);
    assert.equal(code.last.label, '6 个数');
    const mixed = playSequence('press', 0, [0, 'run'], true);
    assert.equal(mixed.last.label, '1 格叠色');
    const circle = playSequence('tiles', 0, [0, 0, 1, 1, 1, 2, 'run'], true);
    assert.equal(circle.last.label, '1 个圆环');
    assert.equal(circle.last.wrong, undefined);
});

test('花窗逐片旋转，三张印版分步叠色，推杆绕一圈回到原位', () => {
    const bloom = playSequence('rosette', 0, [0, 'run']);
    assert.deepEqual(
        bloom.last.frames.map((f) => f.petals),
        [1, 2, 3, 4, 5, 6]
    );
    const inks = playSequence('press', 4, [2, 'run']);
    assert.deepEqual(
        inks.last.frames.map((f) => f.strip[2]),
        [0, 1, 3, 7]
    );
    const slide = playSequence('slider', 0, [1, 1, 'run']);
    assert.equal(slide.last.frames.at(-1).angle, 360);
    assert.match(slide.last.frames.at(-1).text, /右1 格/);
});

test('充电先按容量截断，再扣夜间消耗。回声到海底后原路返回，换位置要重新探测', () => {
    const charged = playSequence('solar', 4, [0, 1, 2, 3, 'run']);
    assert.deepEqual(
        charged.last.frames.map((f) => f.energy),
        [2, 8, 4]
    );
    assert.match(charged.last.frames[1].text, /3 格装不下/);
    const scan = playSequence('echo', 2, ['ping', 3, 'run']);
    assert.deepEqual(
        scan.last.frames.map((f) => f.depth),
        [0, 1, 2, 3, 2, 1, 0]
    );
    assert.equal(scan.index, 1);
    assert.equal(scan.scanned, false);
    assert.equal(actTrial('echo', 2, scan, 'run').state, scan);
    assert.equal(actTrial('echo', 2, scan, 5).state, scan);
});

test('自由测深可换六个测点，每次换点需要重测，绕一圈后回到起点', () => {
    let state = playSequence('echo', 0, [], true);
    const depths = [2, 5, 3, 6, 4, 1, 2];
    for (const depth of depths) {
        const previous = state.last;
        state = actTrial('echo', 0, state, 'ping').state;
        state = actTrial('echo', 0, state, depth).state;
        state = actTrial('echo', 0, state, 'run').state;
        assert.ok(state.last.hit && !state.won);
        assert.equal(state.last.frames.length, 2 * depth + 1);
        assert.equal(state.before, previous);
        state = actTrial('echo', 0, state, 'site').state;
        assert.deepEqual(state.values, [0]);
        assert.equal(actTrial('echo', 0, state, 'run').state, state);
    }
});

test('自制星图和灯号可反复查看，盖住后才能复原，核对不计闯关星', () => {
    for (const [kind, moves] of [
        ['stars', [2, 7, 13]],
        ['beacon', [0, 2, 4]]
    ]) {
        const sample = playSequence(kind, 5, moves, true);
        const preview = actTrial(kind, 5, sample, 'set').state;
        assert.deepEqual(preview.puzzle, sample.values);
        assert.ok(preview.peek);
        assert.equal(actTrial(kind, 5, preview, moves[0]).state, preview);
        const retry = playSequence(
            kind,
            5,
            [...moves, 'set', 'peek', moves[0], 'run', 'peek', 'peek', ...moves.slice(1), 'run'],
            true
        );
        assert.deepEqual(retry.values, sample.values);
        assert.ok(retry.peek && retry.last.hit);
        assert.equal(retry.runs, 2);
        assert.ok(!retry.before.hit);
        assert.ok(!retry.won);
        const edit = actTrial(kind, 5, retry, 'edit').state;
        assert.deepEqual(edit.values, sample.values);
        assert.equal(edit.runs, 0);
        assert.equal(edit.puzzle, null);
    }
});

test('上下限和未完成的剖面只显示提醒，不清空原记录', () => {
    for (const [kind, steps, at] of [
        ['layer', [1], 'run'],
        ['sieve', [], -1],
        ['mirror', [1, 1, 1, 1], 1],
        ['domino', [1], 2],
        ['swing', [1], 1]
    ]) {
        let current = startTrial(kind, 0);
        for (const move of steps) current = actTrial(kind, 0, current, move).state;
        const result = actTrial(kind, 0, current, at);
        assert.equal(result.state, current);
        assert.ok(result.message);
    }
});

test('模型符合光路筛选、距离比、单摆周期和水量边界', () => {
    const sample = (kind, values) => experimentResult(kind, labTasks[kind][0], values).value;
    assert.equal(sample('filter', [3, 6]), 2);
    assert.equal(sample('filter', [6, 3]), 2);
    assert.equal(sample('filter', [1, 4]), 0);
    assert.equal(sample('glide', [4, 1]), 4 * sample('glide', [2, 1]));
    assert.equal(period(64), 2 * period(16));
    assert.equal(swingRun(16, 64).count, 8);
    assert.equal(swingRun(64, 16).count, 2);
    assert.equal(swingRun(25, 9).count, 2);
    assert.equal(sample('runoff', [1, 1, 1, 1]), 0);
    assert.equal(experimentResult('runoff', trials.runoff[5], [1, 1, 1, 1]).value, 4);
    assert.equal(sample('domino', [0, 1, 4]), 2);
    assert.equal(sample('sieve', [2]), 2);
    assert.equal(sample('albedo', [1, 0, 0, 1]), sample('albedo', [1, 1, 0, 0]));
    assert.ok(sample('dry', [0, 0]) > sample('dry', [1, 0]));
});

test('原地再访、猜错风向、量杯溢出、隔行跳跃和重叠摆放给出反馈且不增加操作', () => {
    for (const [kind, level, steps, bad] of [
        ['bee', 0, [0], 0],
        ['wind', 0, [], 3],
        ['rain', 0, [], -1],
        ['jug', 5, [], 6],
        ['route', 1, [], 5],
        ['route', 1, [3], 4],
        ['pack', 0, [], 1],
        ['pack', 1, [1], 0]
    ]) {
        let current = startTrial(kind, level);
        for (const move of steps) current = actTrial(kind, level, current, move).state;
        const { state, message } = actTrial(kind, level, current, bad);
        assert.equal(state, current, kind);
        assert.ok(message, kind);
    }
});

test('量杯与雨量筒的省步挑战可在量程内完成', () => {
    for (const kind of ['rain', 'jug']) {
        for (const [level, data] of trials[kind].entries()) {
            const count = fewestPours(data);
            let states = [startTrial(kind, level)];
            const visited = new Set([data[0]]);
            for (let step = 0; step < count; step++) {
                assert.ok(!states.some((state) => state.won));
                const next = [];
                for (const current of states) {
                    for (const by of [-1, 1, data[2]]) {
                        const { state } = actTrial(kind, level, current, by);
                        if (visited.has(state.value)) continue;
                        visited.add(state.value);
                        next.push(state);
                    }
                }
                states = next;
            }
            assert.ok(states.some((state) => state.won && state.pours === count));
        }
    }
});

test('直管不能跨行通水，转向与齿数分别改变旋转方向和圈数', () => {
    const row = Array.from({ length: 4 }, () => ({ straight: true, angle: 1 }));
    assert.deepEqual(flowPath(row, 2), { wet: [0, 1], connected: false });
    assert.deepEqual(flowPath(row, 4), { wet: [0, 1, 2, 3], connected: true });
    const data = trials.gear[3];
    const start = startTrial('gear', 3);
    assert.equal(gearTurns(data, start), -1);
    const changed = actTrial('gear', 3, start, 2).state;
    assert.equal(gearTurns(data, changed), -0.5);
    assert.equal(gearTurns(data, actTrial('gear', 3, changed, 1).state), 0.5);
});
