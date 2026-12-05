export const LOCAL_PULSE_MS = 840;
export const CORNER_ENTRY_MS = 170;
export const CORNER_ACTION_MS = 325;
export const CORNER_MS = CORNER_ENTRY_MS + CORNER_ACTION_MS + 155;

export const relayTiming = {
    tools: { rail: 700, descent: 740, finish: 720 },
    learn: { rail: 470, descent: 940, finish: 960 },
    games: { rail: LOCAL_PULSE_MS / 2, descent: 680, finish: 760 }
};
