const MAGIC = 'CREATITY_FCOL';
const ASCII_HDR_LEN = 32;
const BIN_HDR_LEN = 28;
const SCHEME_TBL_OFF = ASCII_HDR_LEN + BIN_HDR_LEN;
const FLAG_CRC = 0x0001;

const crc32Table = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
        let c = i;
        for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        t[i] = c;
    }
    return t;
})();

function crc32(bytes) {
    let c = 0xffffffff;
    for (const b of bytes) c = crc32Table[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
}

function unpackFaceIndices(bytes, offset, bits, count) {
    const out = new Uint8Array(count);
    if (bits === 8) {
        for (let i = 0; i < count; i++) out[i] = bytes[offset + i];
    } else {
        const byteCount = Math.ceil((count * 4) / 8);
        for (let b = 0; b < byteCount; b++) {
            const byte = bytes[offset + b];
            out[b * 2] = byte & 0x0f;
            if (b * 2 + 1 < count) out[b * 2 + 1] = byte >> 4;
        }
    }
    return out;
}

export function parseFcol(buffer) {
    const data = new DataView(buffer);
    const bytes = new Uint8Array(buffer);
    const len = buffer.byteLength;

    if (len < ASCII_HDR_LEN + BIN_HDR_LEN) throw new Error(`文件太小 (${len} bytes)`);

    const magic = String.fromCharCode(...bytes.slice(0, MAGIC.length));
    if (magic !== MAGIC) throw new Error(`无效的 magic: "${magic}"`);

    const asciiHdr = String.fromCharCode(...bytes.slice(0, ASCII_HDR_LEN)).replace(/\0/g, '');

    let off = ASCII_HDR_LEN;
    const faceCount = data.getUint32(off, true);
    off += 4;
    const schemeCount = data.getUint16(off, true);
    off += 2;
    const bitsPerFace = data.getUint8(off);
    off += 1;
    off += 1;
    const paletteOff = data.getUint32(off, true);
    off += 4;
    const faceDataOff = data.getUint32(off, true);
    off += 4;
    const fmtVer = data.getUint16(off, true);
    off += 2;
    const creVer = data.getUint16(off, true);
    off += 2;
    const flags = data.getUint16(off, true);

    if (bitsPerFace !== 4 && bitsPerFace !== 8)
        throw new Error(`Invalid bitsPerFace: ${bitsPerFace}`);
    if (!(paletteOff < faceDataOff && faceDataOff < len)) throw new Error(`Invalid offsets`);

    if (flags & FLAG_CRC) {
        const stored = data.getUint32(len - 4, true);
        const computed = crc32(bytes.slice(0, len - 4));
        if (stored !== computed) throw new Error(`CRC 校验失败`);
    }

    const schemeColorCounts = [];
    for (let i = 0; i < schemeCount; i++) schemeColorCounts.push(bytes[SCHEME_TBL_OFF + i]);

    const paletteSlots = 1 << bitsPerFace;
    const perSchemeFaceBytes = Math.ceil((faceCount * bitsPerFace) / 8);
    if (SCHEME_TBL_OFF + schemeCount > paletteOff) throw new Error('FCOL 方案表不完整');
    const payloadEnd = flags & FLAG_CRC ? len - 4 : len;
    if (faceDataOff + schemeCount * perSchemeFaceBytes > payloadEnd) {
        throw new Error('FCOL 面索引数据不完整');
    }

    const schemes = [];
    for (let i = 0; i < schemeCount; i++) {
        const count = schemeColorCounts[i];
        const palette = [];
        const palOff = paletteOff + i * paletteSlots * 3;
        if (count > paletteSlots || palOff + count * 3 > faceDataOff) {
            throw new Error('FCOL 调色板数据不完整');
        }
        for (let j = 0; j < count; j++) {
            const o = palOff + j * 3;
            palette.push([bytes[o], bytes[o + 1], bytes[o + 2]]);
        }

        const fiOff = faceDataOff + i * perSchemeFaceBytes;
        const faceIndices = unpackFaceIndices(bytes, fiOff, bitsPerFace, faceCount);

        const counts = new Uint32Array(count);
        for (let f = 0; f < faceIndices.length; f++) {
            const ci = faceIndices[f];
            if (ci < count) counts[ci]++;
        }

        schemes.push({ colorCount: count, palette, faceIndices, counts });
    }

    return { asciiHdr, faceCount, schemeCount, bitsPerFace, fmtVer, creVer, flags, schemes };
}
