export const CORE = 'http://schemas.microsoft.com/3dmanufacturing/core/2015/02';
export const MATERIAL = 'http://schemas.microsoft.com/3dmanufacturing/material/2015/02';
export const PRODUCTION = 'http://schemas.microsoft.com/3dmanufacturing/production/2015/06';
export const MODEL_PART = '3D/3dmodel.model';
export const RELATIONSHIPS_PART = '_rels/.rels';

export const UNIT_SCALE = new Map(
    Object.entries({
        micron: 0.001,
        millimeter: 1,
        centimeter: 10,
        inch: 25.4,
        foot: 304.8,
        meter: 1000
    })
);
