import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const FACES = 'URFDLB';
const fI = (c: string, n: number) => 9 * FACES.indexOf(c) + n - 1;
const CF = [
  [fI('U', 9), fI('R', 1), fI('F', 3)], [fI('U', 7), fI('F', 1), fI('L', 3)],
  [fI('U', 1), fI('L', 1), fI('B', 3)], [fI('U', 3), fI('B', 1), fI('R', 3)],
  [fI('D', 3), fI('F', 9), fI('R', 7)], [fI('D', 1), fI('L', 9), fI('F', 7)],
  [fI('D', 7), fI('B', 9), fI('L', 7)], [fI('D', 9), fI('R', 9), fI('B', 7)],
];
const EF = [
  [fI('U', 6), fI('R', 2)], [fI('U', 8), fI('F', 2)], [fI('U', 4), fI('L', 2)], [fI('U', 2), fI('B', 2)],
  [fI('D', 6), fI('R', 8)], [fI('D', 2), fI('F', 8)], [fI('D', 4), fI('L', 8)], [fI('D', 8), fI('B', 8)],
  [fI('F', 6), fI('R', 4)], [fI('F', 4), fI('L', 6)], [fI('B', 6), fI('L', 4)], [fI('B', 4), fI('R', 6)],
];
const CC = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EC = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];
const BCP = [[3,0,1,2,4,5,6,7],[4,1,2,0,7,5,6,3],[1,5,2,3,0,4,6,7],[0,1,2,3,5,6,7,4],[0,2,6,3,4,1,5,7],[0,1,3,7,4,5,2,6]];
const BCO = [[0,0,0,0,0,0,0,0],[2,0,0,1,1,0,0,2],[1,2,0,0,2,1,0,0],[0,0,0,0,0,0,0,0],[0,1,2,0,0,2,1,0],[0,0,1,2,0,0,2,1]];
const BEP = [[3,0,1,2,4,5,6,7,8,9,10,11],[8,1,2,3,11,5,6,7,4,9,10,0],[0,9,2,3,4,8,6,7,1,5,10,11],[0,1,2,3,5,6,7,4,8,9,10,11],[0,1,10,3,4,5,9,7,8,2,6,11],[0,1,2,11,4,5,6,10,8,9,3,7]];
const BEO = [[0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0],[0,1,0,0,0,1,0,0,1,1,0,0],[0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,1,0,0,0,1,0,0,1,1]];
const moveName = (m: number) => FACES[(m / 3) | 0] + ['', '2', "'"][m % 3];

interface Cubie { cp: Uint8Array; co: Uint8Array; ep: Uint8Array; eo: Uint8Array; }
const idCube = (): Cubie => ({ cp: Uint8Array.from([0,1,2,3,4,5,6,7]), co: new Uint8Array(8), ep: Uint8Array.from([0,1,2,3,4,5,6,7,8,9,10,11]), eo: new Uint8Array(12) });
const cloneCube = (a: Cubie): Cubie => ({ cp: a.cp.slice(), co: a.co.slice(), ep: a.ep.slice(), eo: a.eo.slice() });
const _cp = new Uint8Array(8), _co = new Uint8Array(8), _ep = new Uint8Array(12), _eo = new Uint8Array(12);
function mulC(a: Cubie, f: number) {
  const cp = BCP[f], co = BCO[f];
  for (let i = 0; i < 8; i++) { _cp[i] = a.cp[cp[i]]; _co[i] = (a.co[cp[i]] + co[i]) % 3; }
  a.cp.set(_cp); a.co.set(_co);
}
function mulE(a: Cubie, f: number) {
  const ep = BEP[f], eo = BEO[f];
  for (let i = 0; i < 12; i++) { _ep[i] = a.ep[ep[i]]; _eo[i] = a.eo[ep[i]] ^ eo[i]; }
  a.ep.set(_ep); a.eo.set(_eo);
}
function turnCube(a: Cubie, m: number) {
  const f = (m / 3) | 0, p = m % 3;
  for (let k = 0; k <= p; k++) { mulC(a, f); mulE(a, f); }
  return a;
}
function isSolved(a: Cubie): boolean {
  for (let i = 0; i < 8; i++) if (a.cp[i] !== i || a.co[i] !== 0) return false;
  for (let i = 0; i < 12; i++) if (a.ep[i] !== i || a.eo[i] !== 0) return false;
  return true;
}
function toFacelets(a: Cubie): string {
  const out = new Array<string>(54);
  for (let i = 0; i < 6; i++) out[9 * i + 4] = FACES[i];
  for (let i = 0; i < 8; i++) for (let n = 0; n < 3; n++) out[CF[i][(n + a.co[i]) % 3]] = CC[a.cp[i]][n];
  for (let i = 0; i < 12; i++) for (let n = 0; n < 2; n++) out[EF[i][(n + a.eo[i]) & 1]] = EC[a.ep[i]][n];
  return out.join('');
}
function fromFacelets(s: string): Cubie {
  const c = idCube();
  for (let i = 0; i < 8; i++) {
    let o = 0;
    while (o < 3 && s[CF[i][o]] !== 'U' && s[CF[i][o]] !== 'D') o++;
    c.cp[i] = CC.indexOf(s[CF[i][o]] + s[CF[i][(o + 1) % 3]] + s[CF[i][(o + 2) % 3]]);
    c.co[i] = o;
  }
  for (let i = 0; i < 12; i++) {
    const a = s[EF[i][0]], b = s[EF[i][1]];
    let j = EC.indexOf(a + b), o = 0;
    if (j < 0) { j = EC.indexOf(b + a); o = 1; }
    c.ep[i] = j; c.eo[i] = o;
  }
  return c;
}
function invCube(a: Cubie): Cubie {
  const b = idCube();
  for (let i = 0; i < 8; i++) { b.cp[a.cp[i]] = i; b.co[a.cp[i]] = (3 - a.co[i]) % 3; }
  for (let i = 0; i < 12; i++) { b.ep[a.ep[i]] = i; b.eo[a.ep[i]] = a.eo[i]; }
  return b;
}

// Combinatorics
const CNK = Array.from({ length: 13 }, () => new Int32Array(13));
for (let n = 0; n <= 12; n++) { CNK[n][0] = 1; for (let k = 1; k <= n; k++) CNK[n][k] = CNK[n - 1][k - 1] + CNK[n - 1][k]; }

function getPerm(v: ArrayLike<number>, n: number): number {
  let idx = 0;
  for (let i = 0; i < n; i++) {
    let c = 0;
    for (let j = i + 1; j < n; j++) if (v[j] < v[i]) c++;
    idx = idx * (n - i) + c;
  }
  return idx;
}
function setPerm(idx: number, out: Uint8Array | Int8Array, n: number) {
  let used = 0, div = n === 4 ? 6 : 5040;
  for (let i = 0; i < n; i++) {
    let q = (idx / div) | 0; idx %= div;
    if (i < n - 1) div = (div / (n - 1 - i)) | 0;
    let v = 0;
    while (true) { if (!(used & (1 << v))) { if (q === 0) break; q--; } v++; }
    used |= 1 << v; out[i] = v;
  }
}
const t4 = new Int8Array(4);
function getEdge4(ep: Uint8Array, start: number): number {
  let comb = 0, k = 0;
  for (let j = 11; j >= 0; j--) { const v = ep[j] - start; if (v >= 0 && v < 4) { comb += CNK[11 - j][k + 1]; t4[3 - k] = v; k++; } }
  return comb * 24 + getPerm(t4, 4);
}
function setEdge4(ep: Uint8Array, idx: number, start: number) {
  let comb = (idx / 24) | 0; setPerm(idx % 24, t4, 4); ep.fill(255);
  for (let j = 0, k = 3; j < 12; j++) { const c = CNK[11 - j][k + 1]; if (comb >= c) { comb -= c; ep[j] = start + t4[3 - k]; if (--k < 0) break; } }
}
function getCorn4(cp: Uint8Array, start: number): number {
  let comb = 0, k = 0;
  for (let j = 0; j < 8; j++) { const v = cp[j] - start; if (v >= 0 && v < 4) { comb += CNK[j][k + 1]; t4[k] = v; k++; } }
  return comb * 24 + getPerm(t4, 4);
}
function setCorn4(cp: Uint8Array, idx: number, start: number) {
  let comb = (idx / 24) | 0; setPerm(idx % 24, t4, 4); cp.fill(255);
  for (let j = 7, k = 3; j >= 0; j--) { const c = CNK[j][k + 1]; if (comb >= c) { comb -= c; cp[j] = start + t4[k]; if (--k < 0) break; } }
}
const getComb8 = (p: ArrayLike<number>) => { let c = 0, k = 0; for (let j = 0; j < 8; j++) if (p[j] < 4) c += CNK[j][++k]; return c; };
const getTwist = (co: Uint8Array) => { let v = 0; for (let i = 0; i < 7; i++) v = v * 3 + co[i]; return v; };
const setTwist = (co: Uint8Array, v: number) => { let p = 0; for (let i = 6; i >= 0; i--) { co[i] = v % 3; p += co[i]; v = (v / 3) | 0; } co[7] = (3 - p % 3) % 3; };
const getFlip = (eo: Uint8Array) => { let v = 0; for (let i = 0; i < 11; i++) v = (v << 1) | eo[i]; return v; };
const setFlip = (eo: Uint8Array, v: number) => { let p = 0; for (let i = 10; i >= 0; i--) { eo[i] = v & 1; p ^= eo[i]; v >>= 1; } eo[11] = p; };

// 48 symmetries (3D facelets)
const SYM_P: Int8Array[] = [], SYM_C: Int8Array[] = [];
const symMove = new Int8Array(48 * 18), symInv48 = new Int8Array(48), symMult16 = new Int8Array(256);
const d4hCP = new Int8Array(128), d4hEP = new Int8Array(192);

function conjFacelets(str: string, s: number): string {
  const P = SYM_P[s], C = SYM_C[s], out = new Array<string>(54);
  for (let i = 0; i < 54; i++) out[P[i]] = FACES[C[FACES.indexOf(str[i])]];
  return out.join('');
}
function initSym() {
  const fp: number[][] = [], fn: number[][] = [];
  for (let f = 0; f < 6; f++) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    if (f === 0) { fp.push([c - 1, 1, r - 1]); fn.push([0, 1, 0]); }
    else if (f === 1) { fp.push([1, 1 - r, 1 - c]); fn.push([1, 0, 0]); }
    else if (f === 2) { fp.push([c - 1, 1 - r, 1]); fn.push([0, 0, 1]); }
    else if (f === 3) { fp.push([c - 1, -1, 1 - r]); fn.push([0, -1, 0]); }
    else if (f === 4) { fp.push([-1, 1 - r, c - 1]); fn.push([-1, 0, 0]); }
    else { fp.push([1 - c, 1 - r, -1]); fn.push([0, 0, -1]); }
  }
  const fk = (p: number[], n: number[]) => `${p[0]},${p[1]},${p[2]}|${n[0]},${n[1]},${n[2]}`;
  const fm = new Map<string, number>();
  for (let i = 0; i < 54; i++) fm.set(fk(fp[i], fn[i]), i);
  const mk = (g: (v: number[]) => number[]) => {
    const P = new Int8Array(54), C = new Int8Array(6);
    for (let i = 0; i < 54; i++) P[i] = fm.get(fk(g(fp[i]), g(fn[i])))!;
    for (let f = 0; f < 6; f++) C[f] = (P[9 * f + 4] / 9) | 0;
    return { P, C };
  };
  const comp = (a: { P: Int8Array; C: Int8Array }, b: { P: Int8Array; C: Int8Array }) => {
    const P = new Int8Array(54), C = new Int8Array(6);
    for (let i = 0; i < 54; i++) P[i] = a.P[b.P[i]];
    for (let f = 0; f < 6; f++) C[f] = a.C[b.C[f]];
    return { P, C };
  };
  const ID = mk(v => v), S_U3 = mk(([x, y, z]) => [y, z, x]), S_F2 = mk(([x, y, z]) => [-x, -y, z]);
  const S_U4 = mk(([x, y, z]) => [-z, y, x]), S_LR = mk(([x, y, z]) => [-x, y, z]);
  let a = ID;
  for (let u3 = 0; u3 < 3; u3++) {
    let b = a;
    for (let f2 = 0; f2 < 2; f2++) {
      let c = b;
      for (let u4 = 0; u4 < 4; u4++) {
        let d = c;
        for (let lr = 0; lr < 2; lr++) { SYM_P.push(d.P); SYM_C.push(d.C); d = comp(d, S_LR); }
        c = comp(c, S_U4);
      }
      b = comp(b, S_F2);
    }
    a = comp(a, S_U3);
  }
  const same = (p1: Int8Array, p2: Int8Array) => { for (let i = 0; i < 54; i++) if (p1[i] !== p2[i]) return false; return true; };
  for (let i = 0; i < 48; i++) {
    const ip = new Int8Array(54); for (let k = 0; k < 54; k++) ip[SYM_P[i][k]] = k;
    for (let j = 0; j < 48; j++) if (same(SYM_P[j], ip)) { symInv48[i] = j; break; }
  }
  for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
    const p = new Int8Array(54); for (let k = 0; k < 54; k++) p[k] = SYM_P[i][SYM_P[j][k]];
    for (let r = 0; r < 16; r++) if (same(SYM_P[r], p)) { symMult16[i * 16 + j] = r; break; }
  }
  const mStr: string[] = [];
  for (let m = 0; m < 18; m++) mStr.push(toFacelets(turnCube(idCube(), m)));
  for (let s = 0; s < 48; s++) for (let m = 0; m < 18; m++) symMove[s * 18 + m] = mStr.indexOf(conjFacelets(mStr[m], s));
  for (let s = 0; s < 16; s++) {
    const P = SYM_P[s];
    for (let ci = 0; ci < 8; ci++) { const f0 = P[CF[ci][0]]; for (let cj = 0; cj < 8; cj++) if (CF[cj][0] === f0) { d4hCP[s * 8 + ci] = cj; break; } }
    for (let ei = 0; ei < 12; ei++) {
      const f0 = P[EF[ei][0]], f1 = P[EF[ei][1]];
      for (let ej = 0; ej < 12; ej++) if ((EF[ej][0] === f0 && EF[ej][1] === f1) || (EF[ej][0] === f1 && EF[ej][1] === f0)) { d4hEP[s * 12 + ei] = ej; break; }
    }
  }
}

// Constants & move filters
const N_TWIST = 2187, N_FLIP = 2048, N_SLICE = 495, N_EDGE4 = 11880, N_CORN4 = 1680;
const N_PERM8 = 40320, N_MPERM = 24, N_COMB8 = 70, N_PERM8_SYM = 2768, N_FS_SYM = 64430, N_P2Y = 1680;
const MOVES2 = new Int8Array([0, 1, 2, 4, 7, 9, 10, 11, 13, 16]);
const NON_M2 = new Int8Array([3, 5, 6, 8, 12, 14, 15, 17]);
const NEXT1 = Array.from({ length: 7 }, (_, l) => { const a: number[] = []; for (let f = 0; f < 6; f++) if (l === 6 || (f !== l && f !== l - 3)) for (let p = 0; p < 3; p++) a.push(f * 3 + p); return Int8Array.from(a); });
const NEXT1_LAST = Array.from({ length: 7 }, (_, l) => Int8Array.from(Array.from(NON_M2).filter(m => l === 6 || (((m / 3) | 0) !== l && ((m / 3) | 0) !== l - 3))));
const NEXT2 = Array.from({ length: 7 }, (_, l) => { const a: number[] = []; for (let i = 0; i < 10; i++) { const f = (MOVES2[i] / 3) | 0; if (l === 6 || (f !== l && f !== l - 3)) a.push(i); } return Int8Array.from(a); });
const NEXT2_BOUND = Array.from({ length: 7 }, (_, l) => { const a: number[] = []; for (let i = 0; i < 10; i++) if (l === 6 || ((MOVES2[i] / 3) | 0) !== l) a.push(i); return Int8Array.from(a); });

// Tables
const twistMove = new Uint16Array(N_TWIST * 18);
const flipMove = new Uint16Array(N_FLIP * 18);
const edge4Move = new Uint16Array(N_EDGE4 * 18);
const sliceMove = new Uint16Array(N_SLICE * 18);
const corn4Move = new Uint16Array(N_CORN4 * 18);
const cpermMove2 = new Uint16Array(N_PERM8 * 10);
const epermMove2 = new Uint16Array(N_PERM8 * 10);
const mpermMove2 = new Uint8Array(N_MPERM * 10);
const comb12to8 = new Int8Array(N_SLICE).fill(-1);
const merge8 = new Uint16Array(N_COMB8 * 576);
const perm8ToComb = new Uint8Array(N_PERM8);

const twistConj = new Uint16Array(N_TWIST * 16);
const fs2sym = new Int32Array(N_SLICE * N_FLIP).fill(-1);
const fsMove = new Int32Array(N_FS_SYM * 18);
const fsSelf = new Uint16Array(N_FS_SYM);

const cperm2sym = new Uint16Array(N_PERM8);
const eperm2sym = new Uint16Array(N_PERM8);
const mpermConj = new Uint8Array(N_MPERM * 16);
const ccombConj = new Uint8Array(N_COMB8 * 16);
const ecombConj = new Uint8Array(N_COMB8 * 16);

// Pruning tables:
// Phase 1: full FlipSliceTwist (64430 * 2187 = 140,908,410), 4-bit nibble packed, exact 0..9, 10 for >=10
const prunFST = new Uint8Array(((N_FS_SYM * N_TWIST) + 1) >>> 1);
// Phase 2: cpermSym*ecomb*mperm (4.65M), epermSym*ccomb*mperm (4.65M), cpermSym*mperm (66K pre-filter)
const prunC = new Uint8Array(N_PERM8_SYM * N_P2Y);
const prunE = new Uint8Array(N_PERM8_SYM * N_P2Y);
const prunCM = new Uint8Array(N_PERM8_SYM * N_MPERM);

function buildSym16(N: number, conj: Uint16Array, raw2sym: Uint16Array, rep: Uint16Array, self: Uint16Array) {
  raw2sym.fill(65535);
  let cls = 0;
  for (let x = 0; x < N; x++) {
    if (raw2sym[x] !== 65535) continue;
    rep[cls] = x;
    let sm = 0;
    for (let s = 0; s < 16; s++) {
      const y = conj[x * 16 + s];
      if (y === x) sm |= 1 << s;
      if (raw2sym[y] === 65535) raw2sym[y] = (cls << 4) | symInv48[s];
    }
    self[cls++] = sm;
  }
}

function bfsPrun2(
  prun: Uint8Array, nY: number, rep: Uint16Array, raw2sym: Uint16Array, self: Uint16Array,
  xMove: Uint16Array, yMove: Uint16Array | Uint8Array, yConj: Uint16Array | Uint8Array
) {
  prun.fill(255);
  prun[0] = 0;
  const q = new Int32Array(N_PERM8_SYM * nY);
  let head = 0, tail = 1;
  q[0] = 0;
  while (head < tail) {
    const cur = q[head++], d1 = prun[cur] + 1;
    const c = (cur / nY) | 0, y = cur - c * nY;
    const xB = rep[c] * 10, yB = y * 10;
    for (let mi = 0; mi < 10; mi++) {
      const cs = raw2sym[xMove[xB + mi]], nc = cs >>> 4, ns = cs & 15;
      const cy = yConj[yMove[yB + mi] * 16 + ns];
      const nIdx = nc * nY + cy;
      if (prun[nIdx] === 255) {
        prun[nIdx] = d1; q[tail++] = nIdx;
        const sm = self[nc];
        if (sm > 1) {
          const cyB = cy * 16, ncB = nc * nY;
          for (let s = 1; s < 16; s++) if (sm & (1 << s)) {
            const sIdx = ncB + yConj[cyB + s];
            if (prun[sIdx] === 255) { prun[sIdx] = d1; q[tail++] = sIdx; }
          }
        }
      }
    }
  }
}

function initTables() {
  initSym();
  const c = idCube();
  for (let i = 0; i < N_TWIST; i++) {
    setTwist(c.co, i);
    for (let f = 0; f < 6; f++) { for (let p = 0; p < 3; p++) { mulC(c, f); twistMove[i * 18 + f * 3 + p] = getTwist(c.co); } mulC(c, f); }
  }
  for (let i = 0; i < N_FLIP; i++) {
    setFlip(c.eo, i);
    for (let f = 0; f < 6; f++) { for (let p = 0; p < 3; p++) { mulE(c, f); flipMove[i * 18 + f * 3 + p] = getFlip(c.eo); } mulE(c, f); }
  }
  for (let i = 0; i < N_EDGE4; i++) {
    setEdge4(c.ep, i, 8);
    for (let f = 0; f < 6; f++) { for (let p = 0; p < 3; p++) { mulE(c, f); edge4Move[i * 18 + f * 3 + p] = getEdge4(c.ep, 8); } mulE(c, f); }
  }
  for (let i = 0; i < N_SLICE; i++) for (let m = 0; m < 18; m++) sliceMove[i * 18 + m] = (edge4Move[i * 432 + m] / 24) | 0;
  for (let i = 0; i < N_CORN4; i++) {
    setCorn4(c.cp, i, 0);
    for (let f = 0; f < 6; f++) { for (let p = 0; p < 3; p++) { mulC(c, f); corn4Move[i * 18 + f * 3 + p] = getCorn4(c.cp, 0); } mulC(c, f); }
  }

  // comb12to8, merge8, Phase-2 moves
  const epT = new Uint8Array(12);
  for (let s = 0; s < N_SLICE; s++) {
    setEdge4(epT, s * 24, 0);
    if (epT[8] === 255 && epT[9] === 255 && epT[10] === 255 && epT[11] === 255) {
      let c8 = 0, k = 0; for (let j = 0; j < 8; j++) if (epT[j] !== 255) c8 += CNK[j][++k];
      comb12to8[s] = c8;
    }
  }
  const p8 = new Uint8Array(8), pA = new Int8Array(4), pB = new Int8Array(4), isA = new Uint8Array(8);
  for (let comb = 0; comb < N_COMB8; comb++) {
    isA.fill(0); let rem = comb;
    for (let j = 7, k = 3; j >= 0; j--) { const cc = CNK[j][k + 1]; if (rem >= cc) { rem -= cc; isA[j] = 1; if (--k < 0) break; } }
    for (let a = 0; a < 24; a++) {
      setPerm(a, pA, 4);
      for (let b = 0; b < 24; b++) {
        setPerm(b, pB, 4);
        let ia = 0, ib = 0;
        for (let j = 0; j < 8; j++) p8[j] = isA[j] ? pA[ia++] : 4 + pB[ib++];
        merge8[(comb * 24 + a) * 24 + b] = getPerm(p8, 8);
      }
    }
  }
  for (let i = 0; i < N_PERM8; i++) {
    setPerm(i, p8, 8);
    perm8ToComb[i] = getComb8(p8);
    for (let mi = 0; mi < 10; mi++) {
      const m = MOVES2[mi], f = (m / 3) | 0, p = m % 3;
      c.cp.set(p8); c.ep.set(p8);
      for (let k = 0; k <= p; k++) { mulC(c, f); mulE(c, f); }
      cpermMove2[i * 10 + mi] = getPerm(c.cp, 8);
      epermMove2[i * 10 + mi] = getPerm(c.ep, 8);
    }
  }
  for (let i = 0; i < N_MPERM; i++) for (let mi = 0; mi < 10; mi++) mpermMove2[i * 10 + mi] = edge4Move[i * 18 + MOVES2[mi]];

  // Conjugations
  const t8 = new Uint8Array(8), t12 = new Uint8Array(12);
  for (let i = 0; i < N_TWIST; i++) {
    setTwist(c.co, i);
    for (let s = 0; s < 16; s++) {
      const mir = s & 1, b = s * 8;
      for (let j = 0; j < 8; j++) { const o = c.co[j]; t8[d4hCP[b + j]] = mir && o ? 3 - o : o; }
      twistConj[i * 16 + s] = getTwist(t8);
    }
  }
  const sliceConj = new Uint16Array(N_SLICE * 16), sliceMask = new Uint16Array(N_SLICE);
  for (let i = 0; i < N_SLICE; i++) {
    setEdge4(c.ep, i * 24, 8);
    let mask = 0; for (let j = 0; j < 11; j++) mask = (mask << 1) | ((c.ep[j] !== 255 ? 1 : 0) ^ (j >= 8 ? 1 : 0));
    sliceMask[i] = mask;
    for (let s = 0; s < 16; s++) {
      t12.fill(0); const b = s * 12;
      for (let j = 0; j < 12; j++) if (c.ep[j] !== 255) t12[d4hEP[b + j]] = 1;
      let comb = 0, k = 0; for (let j = 11; j >= 0; j--) if (t12[j]) comb += CNK[11 - j][++k];
      sliceConj[i * 16 + s] = comb;
    }
  }
  const flipPerm16 = new Uint16Array(N_FLIP * 16);
  for (let i = 0; i < N_FLIP; i++) {
    setFlip(c.eo, i);
    for (let s = 0; s < 16; s++) { const b = s * 12; for (let j = 0; j < 12; j++) t12[d4hEP[b + j]] = c.eo[j]; flipPerm16[i * 16 + s] = getFlip(t12); }
  }

  // FlipSlice 16-sym classes (64430) & fsMove
  const fsRep = new Int32Array(N_FS_SYM);
  let fcls = 0;
  for (let sl = 0; sl < N_SLICE; sl++) {
    const slB = sl * 16, fm = sliceMask[sl];
    for (let fl = 0; fl < N_FLIP; fl++) {
      const raw = (sl << 11) | fl;
      if (fs2sym[raw] !== -1) continue;
      fsRep[fcls] = raw;
      let sm = 0;
      for (let s = 0; s < 16; s++) {
        const nraw = (sliceConj[slB + s] << 11) | flipPerm16[((s & 2) ? (fl ^ fm) : fl) * 16 + s];
        if (nraw === raw) sm |= 1 << s;
        if (fs2sym[nraw] === -1) fs2sym[nraw] = (fcls << 4) | symInv48[s];
      }
      fsSelf[fcls++] = sm;
    }
  }
  for (let cl = 0; cl < N_FS_SYM; cl++) {
    const raw = fsRep[cl], slB = (raw >>> 11) * 18, flB = (raw & 2047) * 18, oB = cl * 18;
    for (let m = 0; m < 18; m++) fsMove[oB + m] = fs2sym[(sliceMove[slB + m] << 11) | flipMove[flB + m]];
  }

  // Build FlipSliceTwist pruning table (exact 0..9, 10 for >=10)
  prunFST.fill(0xaa);
  prunFST[0] = 0xa0; // idx 0 -> 0
  let front = new Int32Array(800000), fLen = 1;
  front[0] = 0;
  for (let d = 0; d < 7; d++) {
    const nextF = new Int32Array(d < 4 ? 10000 : (d === 4 ? 80000 : (d === 5 ? 800000 : 0)));
    let nLen = 0; const d1 = d + 1;
    for (let i = 0; i < fLen; i++) {
      const cur = front[i], cl = (cur / N_TWIST) | 0, tw = cur - cl * N_TWIST;
      const cB = cl * 18, twB = tw * 18;
      for (let m = 0; m < 18; m++) {
        const nfs = fsMove[cB + m], nc = nfs >>> 4, ns = nfs & 15;
        const ntw = twistConj[twistMove[twB + m] * 16 + ns];
        const nIdx = nc * N_TWIST + ntw, p = nIdx >>> 1, sh = (nIdx & 1) << 2;
        if (((prunFST[p] >>> sh) & 15) === 10) {
          prunFST[p] = (prunFST[p] & (sh ? 0x0f : 0xf0)) | (d1 << sh);
          if (nextF.length) nextF[nLen] = nIdx;
          nLen++;
          const sm = fsSelf[nc];
          if (sm > 1) {
            const ntwB = ntw * 16, ncB = nc * N_TWIST;
            for (let s = 1; s < 16; s++) if (sm & (1 << s)) {
              const sIdx = ncB + twistConj[ntwB + s], p2 = sIdx >>> 1, sh2 = (sIdx & 1) << 2;
              if (((prunFST[p2] >>> sh2) & 15) === 10) {
                prunFST[p2] = (prunFST[p2] & (sh2 ? 0x0f : 0xf0)) | (d1 << sh2);
                if (nextF.length) nextF[nLen] = sIdx;
                nLen++;
              }
            }
          }
        }
      }
    }
    front = nextF; fLen = nLen;
  }
  const ncBaseA = new Int32Array(18), nsA = new Int8Array(18), smA = new Uint16Array(18);
  for (let d = 7; d <= 8; d++) {
    const d1 = d + 1;
    for (let cl = 0; cl < N_FS_SYM; cl++) {
      const cB = cl * 18;
      for (let m = 0; m < 18; m++) {
        const nfs = fsMove[cB + m], nc = nfs >>> 4;
        ncBaseA[m] = nc * N_TWIST; nsA[m] = nfs & 15; smA[m] = fsSelf[nc];
      }
      const base = cl * N_TWIST;
      for (let tw = 0; tw < N_TWIST; tw++) {
        const idx = base + tw;
        if (((prunFST[idx >>> 1] >>> ((idx & 1) << 2)) & 15) !== d) continue;
        const twB = tw * 18;
        for (let m = 0; m < 18; m++) {
          const ntw = twistConj[twistMove[twB + m] * 16 + nsA[m]];
          const nIdx = ncBaseA[m] + ntw, p = nIdx >>> 1, sh = (nIdx & 1) << 2;
          if (((prunFST[p] >>> sh) & 15) === 10) {
            prunFST[p] = (prunFST[p] & (sh ? 0x0f : 0xf0)) | (d1 << sh);
            const sm = smA[m];
            if (sm > 1) {
              const ntwB = ntw * 16, ncB = ncBaseA[m];
              for (let s = 1; s < 16; s++) if (sm & (1 << s)) {
                const sIdx = ncB + twistConj[ntwB + s], p2 = sIdx >>> 1, sh2 = (sIdx & 1) << 2;
                if (((prunFST[p2] >>> sh2) & 15) === 10) prunFST[p2] = (prunFST[p2] & (sh2 ? 0x0f : 0xf0)) | (d1 << sh2);
              }
            }
          }
        }
      }
    }
  }

  // Phase-2 conjugations, sym classes, & huge pruning tables
  const cpermConj = new Uint16Array(N_PERM8 * 16), epermConj = new Uint16Array(N_PERM8 * 16);
  for (let i = 0; i < N_PERM8; i++) {
    setPerm(i, p8, 8);
    for (let s = 0; s < 16; s++) {
      const cb = s * 8, eb = s * 12;
      for (let j = 0; j < 8; j++) t8[d4hCP[cb + j]] = d4hCP[cb + p8[j]];
      cpermConj[i * 16 + s] = getPerm(t8, 8);
      for (let j = 0; j < 8; j++) t8[d4hEP[eb + j]] = d4hEP[eb + p8[j]];
      epermConj[i * 16 + s] = getPerm(t8, 8);
    }
  }
  for (let i = 0; i < N_MPERM; i++) {
    setPerm(i, pA, 4);
    for (let s = 0; s < 16; s++) {
      const eb = s * 12;
      for (let j = 0; j < 4; j++) pB[d4hEP[eb + 8 + j] - 8] = d4hEP[eb + 8 + pA[j]] - 8;
      mpermConj[i * 16 + s] = getPerm(pB, 4);
    }
  }
  for (let comb = 0; comb < N_COMB8; comb++) {
    isA.fill(0); let rem = comb;
    for (let j = 7, k = 3; j >= 0; j--) { const cc = CNK[j][k + 1]; if (rem >= cc) { rem -= cc; isA[j] = 1; if (--k < 0) break; } }
    for (let s = 0; s < 16; s++) {
      const fUD = s >= 8 ? 1 : 0, cb = s * 8, eb = s * 12;
      t8.fill(4); for (let j = 0; j < 8; j++) if ((isA[j] ^ fUD) === 1) t8[d4hCP[cb + j]] = 0;
      ccombConj[comb * 16 + s] = getComb8(t8);
      t8.fill(4); for (let j = 0; j < 8; j++) if ((isA[j] ^ fUD) === 1) t8[d4hEP[eb + j]] = 0;
      ecombConj[comb * 16 + s] = getComb8(t8);
    }
  }
  const cpermRep = new Uint16Array(N_PERM8_SYM), cpermSelf = new Uint16Array(N_PERM8_SYM);
  const epermRep = new Uint16Array(N_PERM8_SYM), epermSelf = new Uint16Array(N_PERM8_SYM);
  buildSym16(N_PERM8, cpermConj, cperm2sym, cpermRep, cpermSelf);
  buildSym16(N_PERM8, epermConj, eperm2sym, epermRep, epermSelf);

  const combMoveC = new Uint8Array(N_COMB8 * 10), combMoveE = new Uint8Array(N_COMB8 * 10);
  for (let comb = 0; comb < N_COMB8; comb++) {
    const p = merge8[comb * 576];
    for (let mi = 0; mi < 10; mi++) { combMoveC[comb * 10 + mi] = perm8ToComb[cpermMove2[p * 10 + mi]]; combMoveE[comb * 10 + mi] = perm8ToComb[epermMove2[p * 10 + mi]]; }
  }
  const yMoveE = new Uint16Array(N_P2Y * 10), yMoveC = new Uint16Array(N_P2Y * 10);
  const yConjE = new Uint16Array(N_P2Y * 16), yConjC = new Uint16Array(N_P2Y * 16);
  for (let comb = 0; comb < N_COMB8; comb++) for (let mp = 0; mp < N_MPERM; mp++) {
    const y = comb * 24 + mp;
    for (let mi = 0; mi < 10; mi++) {
      yMoveE[y * 10 + mi] = combMoveE[comb * 10 + mi] * 24 + mpermMove2[mp * 10 + mi];
      yMoveC[y * 10 + mi] = combMoveC[comb * 10 + mi] * 24 + mpermMove2[mp * 10 + mi];
    }
    for (let s = 0; s < 16; s++) {
      yConjE[y * 16 + s] = ecombConj[comb * 16 + s] * 24 + mpermConj[mp * 16 + s];
      yConjC[y * 16 + s] = ccombConj[comb * 16 + s] * 24 + mpermConj[mp * 16 + s];
    }
  }
  bfsPrun2(prunCM, N_MPERM, cpermRep, cperm2sym, cpermSelf, cpermMove2, mpermMove2, mpermConj);
  bfsPrun2(prunC, N_P2Y, cpermRep, cperm2sym, cpermSelf, cpermMove2, yMoveE, yConjE);
  bfsPrun2(prunE, N_P2Y, epermRep, eperm2sym, epermSelf, epermMove2, yMoveC, yConjC);
}

interface View {
  invSym: number; inv: number;
  fsCls0: number; fsSym0: number; twist0: number;
  e40: number; u40: number; d40: number; uc40: number; dc40: number;
  minD1: number;
}
function makeView(faceStr: string, axis: number, inv: number): View {
  const sym = axis * 16;
  let c = fromFacelets(sym === 0 ? faceStr : conjFacelets(faceStr, sym));
  if (inv) c = invCube(c);
  const twist0 = getTwist(c.co), flip0 = getFlip(c.eo), e40 = getEdge4(c.ep, 8);
  const fs0 = fs2sym[(((e40 / 24) | 0) << 11) | flip0];
  const fsCls0 = fs0 >>> 4, fsSym0 = fs0 & 15;
  const idx0 = fsCls0 * N_TWIST + twistConj[twist0 * 16 + fsSym0];
  return {
    invSym: symInv48[sym], inv, fsCls0, fsSym0, twist0, e40,
    u40: getEdge4(c.ep, 0), d40: getEdge4(c.ep, 4), uc40: getCorn4(c.cp, 0), dc40: getCorn4(c.cp, 4),
    minD1: (prunFST[idx0 >>> 1] >>> ((idx0 & 1) << 2)) & 15,
  };
}
function mapSolution(path: Int8Array, len: number, invSym: number, inv: number): number[] {
  const out = new Array<number>(len), sB = invSym * 18;
  if (!inv) { for (let i = 0; i < len; i++) out[i] = symMove[sB + path[i]]; }
  else { for (let i = 0; i < len; i++) { const m = path[len - 1 - i]; out[i] = symMove[sB + ((m / 3) | 0) * 3 + (2 - (m % 3))]; } }
  return out;
}
function verify(orig: Cubie, moves: number[]): boolean {
  const c = cloneCube(orig);
  for (let i = 0; i < moves.length; i++) turnCube(c, moves[i]);
  return isSolved(c);
}

function solveSixViews(origCube: Cubie, faceStr: string, nodeBudget: number): { moves: number[]; spent: number } {
  if (isSolved(origCube)) return { moves: [], spent: 0 };
  const views: View[] = [];
  for (let a = 0; a < 3; a++) { views.push(makeView(faceStr, a, 0)); views.push(makeView(faceStr, a, 1)); }

  const path = new Int8Array(32);
  let best: number[] | null = null, bestLen = 25, spent = 0, viewLimit = 0;
  let viewHitLimit = false, doneAll = false, curV = views[0];

  function phase2(depth: number, togo: number, cp: number, ep: number, mp: number, last: number, bound: boolean): boolean {
    if (++spent > viewLimit) { viewHitLimit = true; return false; }
    const next = bound ? NEXT2_BOUND[last] : NEXT2[last];
    const cpB = cp * 10, epB = ep * 10, mpB = mp * 10;
    if (togo === 1) {
      for (let k = 0; k < next.length; k++) {
        const mi = next[k];
        if (cpermMove2[cpB + mi] === 0 && mpermMove2[mpB + mi] === 0 && epermMove2[epB + mi] === 0) {
          path[depth] = MOVES2[mi];
          return true;
        }
      }
      return false;
    }
    const nt = togo - 1;
    for (let k = 0; k < next.length; k++) {
      const mi = next[k];
      const ncp = cpermMove2[cpB + mi], nep = epermMove2[epB + mi], nmp = mpermMove2[mpB + mi];
      const cs = cperm2sym[ncp], csym = cs & 15;
      if (prunC[(cs >>> 4) * N_P2Y + ecombConj[perm8ToComb[nep] * 16 + csym] * 24 + mpermConj[nmp * 16 + csym]] > nt) continue;
      const es = eperm2sym[nep], esym = es & 15;
      if (prunE[(es >>> 4) * N_P2Y + ccombConj[perm8ToComb[ncp] * 16 + esym] * 24 + mpermConj[nmp * 16 + esym]] > nt) continue;
      const m = MOVES2[mi];
      path[depth] = m;
      if (phase2(depth + 1, nt, ncp, nep, nmp, (m / 3) | 0, false)) return true;
      if (viewHitLimit) return false;
    }
    return false;
  }

  function startPhase2(d1: number) {
    if ((spent += 2) > viewLimit) { viewHitLimit = true; return; }
    const maxD2 = bestLen - 1 - d1;
    if (maxD2 < 0) return;
    let e4 = curV.e40, uc4 = curV.uc40, dc4 = curV.dc40;
    for (let i = 0; i < d1; i++) { const m = path[i]; e4 = edge4Move[e4 * 18 + m]; uc4 = corn4Move[uc4 * 18 + m]; dc4 = corn4Move[dc4 * 18 + m]; }
    const mp = e4, cp = merge8[(((uc4 / 24) | 0) * 24 + (uc4 % 24)) * 24 + (dc4 % 24)];
    const cs = cperm2sym[cp], cc = cs >>> 4, csym = cs & 15;
    if (prunCM[cc * 24 + mpermConj[mp * 16 + csym]] > maxD2) return;

    let u4 = curV.u40, d4 = curV.d40;
    for (let i = 0; i < d1; i++) { const m = path[i]; u4 = edge4Move[u4 * 18 + m]; d4 = edge4Move[d4 * 18 + m]; }
    const ep = merge8[(comb12to8[(u4 / 24) | 0] * 24 + (u4 % 24)) * 24 + (d4 % 24)];
    let d2min = prunC[cc * N_P2Y + ecombConj[perm8ToComb[ep] * 16 + csym] * 24 + mpermConj[mp * 16 + csym]];
    if (d2min > maxD2) return;
    const es = eperm2sym[ep], esym = es & 15;
    const d2e = prunE[(es >>> 4) * N_P2Y + ccombConj[perm8ToComb[cp] * 16 + esym] * 24 + mpermConj[mp * 16 + esym]];
    if (d2e > d2min) d2min = d2e;
    if (d2min > maxD2) return;

    if (d2min === 0) {
      if (cp === 0 && ep === 0 && mp === 0) {
        const cand = mapSolution(path, d1, curV.invSym, curV.inv);
        if (verify(origCube, cand)) { best = cand; bestLen = d1; if (bestLen <= 13) doneAll = true; }
      }
      return;
    }
    const last = d1 === 0 ? 6 : (path[d1 - 1] / 3) | 0;
    for (let d2 = d2min; d1 + d2 < bestLen; d2++) {
      if (phase2(d1, d2, cp, ep, mp, last, d1 > 0)) {
        const cand = mapSolution(path, d1 + d2, curV.invSym, curV.inv);
        if (verify(origCube, cand)) { best = cand; bestLen = d1 + d2; if (bestLen <= 13) doneAll = true; }
        return;
      }
      if (viewHitLimit) return;
    }
  }

  function phase1(depth: number, togo: number, cls: number, sym: number, twist: number, last: number) {
    if (++spent > viewLimit) { viewHitLimit = true; return; }
    const cB = cls * 18, sB = sym * 18, tB = twist * 18;
    if (togo === 1) {
      const next = NEXT1_LAST[last];
      for (let k = 0; k < next.length; k++) {
        const m = next[k];
        if (twistMove[tB + m] === 0 && (fsMove[cB + symMove[sB + m]] >>> 4) === 0) {
          path[depth] = m;
          startPhase2(depth + 1);
          if (viewHitLimit || doneAll || depth + 1 >= bestLen) return;
        }
      }
      return;
    }
    const next = NEXT1[last], nt = togo - 1;
    for (let k = 0; k < next.length; k++) {
      const m = next[k];
      const nfs = fsMove[cB + symMove[sB + m]];
      const nCls = nfs >>> 4;
      const nSym = symMult16[((nfs & 15) << 4) | sym];
      const nTw = twistMove[tB + m];
      const idx = nCls * N_TWIST + twistConj[(nTw << 4) | nSym];
      const d = (prunFST[idx >>> 1] >>> ((idx & 1) << 2)) & 15;
      if (d > nt) continue;
      if (d === 0 && nt <= 2) continue;
      path[depth] = m;
      phase1(depth + 1, nt, nCls, nSym, nTw, (m / 3) | 0);
      if (viewHitLimit || doneAll || depth + togo >= bestLen) return;
    }
  }

  const active = new Uint8Array(6).fill(1);
  let activeCount = 6;
  for (let d1 = 0; d1 < bestLen && !doneAll && activeCount > 0 && spent < nodeBudget; d1++) {
    let remAct = activeCount;
    for (let vi = 0; vi < 6 && !doneAll && spent < nodeBudget; vi++) {
      if (!active[vi]) continue;
      const v = views[vi]; curV = v;
      if (v.minD1 > d1) { remAct--; continue; }
      viewLimit = spent + Math.ceil((nodeBudget - spent) / remAct);
      viewHitLimit = false;
      if (d1 === 0) { if (v.fsCls0 === 0 && v.twist0 === 0) startPhase2(0); }
      else phase1(0, d1, v.fsCls0, v.fsSym0, v.twist0, 6);
      if (viewHitLimit) { active[vi] = 0; activeCount--; }
      remAct--;
    }
  }
  return { moves: best ?? [], spent };
}

initTables();
const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const ids = readdirSync(I).sort();
const PER_CUBE_BUDGET = 2_000_000;
let pool = 0;
for (const id of ids) {
  const faceStr = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const cube = fromFacelets(faceStr);
  const budget = PER_CUBE_BUDGET + pool;
  let { moves, spent } = solveSixViews(cube, faceStr, budget);
  if ((moves.length === 0 && !isSolved(cube)) || !verify(cube, moves)) moves = solveSixViews(cube, faceStr, 30_000_000).moves;
  pool = Math.max(0, budget - spent);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}
