// Two fingerprints of a photo. `file` is the exact file. `look` is 64 bits that stay
// nearly the same when a picture is saved again, resized or brightened.
//
// Phone photos are 12 megapixels, too big to open fully in an edge function. A JPEG
// already holds the average of every 8x8 block, so only those averages are read here.

export interface Fingerprint {
  file: string;
  /** Null when the picture is too plain to compare, or can't be read as a JPEG. */
  look: string | null;
}

export async function fingerprint(bytes: Uint8Array): Promise<Fingerprint> {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes as Uint8Array<ArrayBuffer>));
  const file = [...digest].map((b) => b.toString(16).padStart(2, "0")).join("");
  let look = null;
  try {
    look = lookOf(readBlocks(bytes));
  } catch (err) {
    console.warn("Could not read what the photo looks like:", err);
  }
  return { file, look };
}

export interface Grey {
  width: number;
  height: number;
  data: Float32Array;
}

const SIDE = 32;
/** Below this much light and dark, two different pictures would look the same. */
const PLAIN = 5;

/** A perceptual hash: the 8x8 broadest shapes in the picture, each above or below the middle. */
export function lookOf(grey: Grey): string | null {
  const small = shrink(grey);
  const mean = small.reduce((a, b) => a + b, 0) / small.length;
  const spread = Math.sqrt(small.reduce((a, b) => a + (b - mean) ** 2, 0) / small.length);
  if (spread < PLAIN) return null;

  const wave = (u: number, x: number) => Math.cos(((2 * x + 1) * u * Math.PI) / (2 * SIDE));
  const shapes: number[] = [];
  // From 1, because 0 is only how bright the picture is.
  for (let v = 1; v <= 8; v++) {
    for (let u = 1; u <= 8; u++) {
      let sum = 0;
      for (let y = 0; y < SIDE; y++) {
        for (let x = 0; x < SIDE; x++) sum += small[y * SIDE + x] * wave(u, x) * wave(v, y);
      }
      shapes.push(sum);
    }
  }
  const sorted = [...shapes].sort((a, b) => a - b);
  const middle = (sorted[31] + sorted[32]) / 2;
  return shapes.map((s) => (s > middle ? "1" : "0")).join("");
}

/** Averages the picture down to SIDE by SIDE. */
function shrink({ width, height, data }: Grey): Float32Array {
  const out = new Float32Array(SIDE * SIDE);
  // The share of each pixel that falls in each cell, so sizes that don't divide evenly still match.
  const spans = (size: number) =>
    Array.from({ length: SIDE }, (_, i) => {
      const from = (i * size) / SIDE;
      const to = ((i + 1) * size) / SIDE;
      const parts: [number, number][] = [];
      for (let p = Math.floor(from); p < Math.min(size, Math.ceil(to)); p++) {
        parts.push([p, Math.min(p + 1, to) - Math.max(p, from)]);
      }
      return parts;
    });
  const across = spans(width);
  const down = spans(height);
  const cell = (width / SIDE) * (height / SIDE);
  for (let y = 0; y < SIDE; y++) {
    for (let x = 0; x < SIDE; x++) {
      let sum = 0;
      for (const [py, h] of down[y]) for (const [px, w] of across[x]) sum += data[py * width + px] * w * h;
      out[y * SIDE + x] = sum / cell;
    }
  }
  return out;
}

// ---- JPEG ----

interface Table {
  /** For each code length, the first code, the first place in `values`, and how many. */
  first: number[];
  place: number[];
  count: number[];
  values: Uint8Array;
}
interface Part {
  id: number;
  h: number;
  v: number;
  quant: number;
  dc?: Table;
  ac?: Table;
  last: number;
}

/** The brightness of every 8x8 block. Reads baseline and progressive JPEGs. */
export function readBlocks(b: Uint8Array): Grey {
  if (b[0] !== 0xff || b[1] !== 0xd8) throw new Error("Not a JPEG");
  const quants: number[] = [];
  const tables = new Map<number, Table>();
  let parts: Part[] = [];
  let width = 0;
  let height = 0;
  let progressive = false;
  let restart = 0;
  let at = 2;

  for (;;) {
    while (b[at] === 0xff && b[at + 1] === 0xff) at++;
    if (at + 4 > b.length || b[at] !== 0xff) throw new Error("Broken JPEG");
    const kind = b[at + 1];
    const start = at + 4;
    const end = at + 2 + ((b[at + 2] << 8) | b[at + 3]);
    if (kind === 0xdb) {
      for (let p = start; p < end; ) {
        const wide = b[p] >> 4;
        // Only the first number, for the block's average.
        quants[b[p] & 15] = wide ? (b[p + 1] << 8) | b[p + 2] : b[p + 1];
        p += 1 + 64 * (wide ? 2 : 1);
      }
    } else if (kind === 0xc4) {
      for (let p = start; p < end; ) {
        const id = b[p++];
        const count = [0, ...b.subarray(p, p + 16)];
        p += 16;
        const first: number[] = [];
        const place: number[] = [];
        let code = 0;
        let used = 0;
        for (let len = 1; len <= 16; len++) {
          first[len] = code;
          place[len] = used;
          code = (code + count[len]) << 1;
          used += count[len];
        }
        tables.set(id, { first, place, count, values: b.subarray(p, p + used) });
        p += used;
      }
    } else if (kind === 0xc0 || kind === 0xc1 || kind === 0xc2) {
      progressive = kind === 0xc2;
      height = (b[start + 1] << 8) | b[start + 2];
      width = (b[start + 3] << 8) | b[start + 4];
      parts = Array.from({ length: b[start + 5] }, (_, i) => {
        const p = start + 6 + i * 3;
        return { id: b[p], h: b[p + 1] >> 4, v: b[p + 1] & 15, quant: b[p + 2], last: 0 };
      });
    } else if (kind === 0xdd) {
      restart = (b[start] << 8) | b[start + 1];
    } else if (kind === 0xda) {
      const inScan = Array.from({ length: b[start] }, (_, i) => {
        const part = parts.find((one) => one.id === b[start + 1 + i * 2]);
        if (!part) throw new Error("Broken JPEG");
        const ids = b[start + 2 + i * 2];
        part.dc = tables.get(ids >> 4);
        part.ac = tables.get(16 | (ids & 15));
        return part;
      });
      const shift = progressive ? b[end - 1] & 15 : 0;
      return scan(b, end, { parts, inScan, width, height, restart, shift, quant: quants, progressive });
    } else if (kind === 0xd9 || (kind >= 0xc3 && kind <= 0xcf)) {
      throw new Error("A kind of JPEG we don't read");
    }
    at = end;
  }
}

interface Scan {
  parts: Part[];
  inScan: Part[];
  width: number;
  height: number;
  restart: number;
  shift: number;
  quant: number[];
  progressive: boolean;
}

/** The first scan holds the averages of every block, in both kinds. */
function scan(b: Uint8Array, at: number, s: Scan): Grey {
  const light = s.parts[0];
  if (!light || !s.inScan.includes(light) || !s.width || !s.height) throw new Error("Broken JPEG");
  // A scan of one part goes block by block, whatever its sampling says.
  const alone = s.inScan.length === 1;
  const most = (key: "h" | "v") => Math.max(...s.parts.map((p) => p[key]));
  const width = Math.ceil((s.width * light.h) / most("h") / 8);
  const height = Math.ceil((s.height * light.v) / most("v") / 8);
  const h = alone ? 1 : light.h;
  const v = alone ? 1 : light.v;
  const across = Math.ceil(width / h);
  const down = Math.ceil(height / v);
  if (across * down > 1_000_000) throw new Error("Too big");
  const data = new Float32Array(width * height);
  const scale = ((s.quant[light.quant] ?? 1) * (1 << s.shift)) / 8;

  let held = 0;
  let bits = 0;
  const bit = () => {
    if (!bits) {
      // Past the end, or at a marker, there is nothing left but zeros.
      const next = at < b.length ? b[at] : 0xff;
      if (next === 0xff && b[at + 1] !== 0) held = 0;
      else {
        held = next;
        at += next === 0xff ? 2 : 1;
      }
      bits = 8;
    }
    return (held >> --bits) & 1;
  };
  const symbol = (table?: Table) => {
    if (!table) throw new Error("Broken JPEG");
    let code = 0;
    for (let len = 1; len <= 16; len++) {
      code = (code << 1) | bit();
      const i = code - table.first[len];
      if (i < table.count[len]) return table.values[table.place[len] + i];
    }
    throw new Error("Broken JPEG");
  };
  const number = (size: number) => {
    let n = 0;
    for (let i = 0; i < size; i++) n = (n << 1) | bit();
    return size && n < 1 << (size - 1) ? n - (1 << size) + 1 : n;
  };

  for (let unit = 0; unit < across * down; unit++) {
    if (s.restart && unit && unit % s.restart === 0) {
      bits = 0;
      while (at < b.length && !(b[at] === 0xff && b[at + 1] >= 0xd0 && b[at + 1] <= 0xd7)) at++;
      at += 2;
      for (const part of s.inScan) part.last = 0;
    }
    const x = (unit % across) * h;
    const y = Math.floor(unit / across) * v;
    for (const part of s.inScan) {
      for (let i = 0; i < (alone ? 1 : part.h * part.v); i++) {
        part.last += number(symbol(part.dc));
        if (part === light) {
          const px = x + (i % h);
          const py = y + Math.floor(i / h);
          if (px < width && py < height) data[py * width + px] = part.last * scale + 128;
        }
        // The detail inside the block has to be read past, not kept.
        for (let k = 1; !s.progressive && k < 64; k++) {
          const rs = symbol(part.ac);
          const size = rs & 15;
          if (!size && rs !== 0xf0) break;
          k += rs >> 4;
          for (let j = 0; j < size; j++) bit();
        }
      }
    }
  }
  return { width, height, data };
}
