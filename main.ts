import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const FACES = 'URFDLB';
const fIdx = (c: string, n: number) => 9 * FACES.indexOf(c) + n - 1;
const CF = [
  [fIdx('U', 9), fIdx('R', 1), fIdx('F', 3)], [fIdx('U', 7), fIdx('F', 1), fIdx('L', 3)],
  [fIdx('U', 1), fIdx('L', 1), fIdx('B', 3)], [fIdx('U', 3), fIdx('B', 1), fIdx('R', 3)],
  [fIdx('D', 3), fIdx('F', 9), fIdx('R', 7)], [fIdx('D', 1), fIdx('L', 9), fIdx('F', 7)],
  [fIdx('D', 7), fIdx('B', 9), fIdx('L', 7)], [fIdx('D', 9), fIdx('R', 9), fIdx('B', 7)],
];
const EF = [
  [fIdx('U', 6), fIdx('R', 2)], [fIdx('U', 8), fIdx('F', 2)], [fIdx('U', 4), fIdx('L', 2)], [fIdx('U', 2), fIdx('B', 2)],
  [fIdx('D', 6), fIdx('R', 8)], [fIdx('D', 2), fIdx('F', 8)], [fIdx('D', 4), fIdx('L', 8)], [fIdx('D', 8), fIdx('B', 8)],
  [fIdx('F', 6), fIdx('R', 4)], [fIdx('F', 4), fIdx('L', 6)], [fIdx('B', 6), fIdx('L', 4)], [fIdx('B', 4), fIdx('R', 6)],
];
const CC = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EC = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];

const BASIC_CP = [
  [3, 0, 1, 2, 4, 5, 6, 7], [4, 1, 2, 0, 7, 5, 6, 3], [1, 5, 2, 3, 0, 4, 6, 7],
  [0, 1, 2, 3, 5, 6, 7, 4], [0, 2, 6, 3, 4, 1, 5, 7], [0, 1, 3, 7, 4, 5, 2, 6],
];
const BASIC_CO = [
  [0, 0, 0, 0, 0, 0, 0, 0], [2, 0, 0, 1, 1, 0, 0, 2], [1, 2, 0, 0, 2, 1, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0], [0, 1, 2, 0, 0, 2, 1, 0], [0, 0, 1, 2, 0, 0, 2, 1],
];
const BASIC_EP = [
  [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0],
  [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11], [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11],
  [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11], [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7],
];
const BASIC_EO = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1],
];

const moveName = (m: number) => FACES[(m / 3) | 0] + ['', '2', "'"][m % 3];

interface Cubie { cp: Uint8Array; co: Uint8Array; ep: Uint8Array; eo: Uint8Array; }

function idCube(): Cubie {
  const c: Cubie = { cp: new Uint8Array(8), co: new Uint8Array(8), ep: new Uint8Array(12), eo: new Uint8Array(12) };
  for (let i = 0; i < 8; i++) c.cp[i] = i;
  for (let i = 0; i < 12; i++) c.ep[i] = i;
  return c;
}
function cloneCube(a: Cubie): Cubie {
  return { cp: a.cp.slice(), co: a.co.slice(), ep: a.ep.slice(), eo: a.eo.slice() };
}
const _ncp = new Uint8Array(8), _nco = new Uint8Array(8);
function mulCorner(a: Cubie, cp: ArrayLike<number>, co: ArrayLike<number>) {
  for (let i = 0; i < 8; i++) {
    const f = cp[i];
    _ncp[i] = a.cp[f];
    _nco[i] = (a.co[f] + co[i]) % 3;
  }
  a.cp.set(_ncp); a.co.set(_nco);
}
const _nep = new Uint8Array(12), _neo = new Uint8Array(12);
function mulEdge(a: Cubie, ep: ArrayLike<number>, eo: ArrayLike<number>) {
  for (let i = 0; i < 12; i++) {
    const f = ep[i];
    _nep[i] = a.ep[f];
    _neo[i] = a.eo[f] ^ eo[i];
  }
  a.ep.set(_nep); a.eo.set(_neo);
}
function turnCube(a: Cubie, m: number) {
  const f = (m / 3) | 0, p = m % 3;
  for (let k = 0; k <= p; k++) {
    mulCorner(a, BASIC_CP[f], BASIC_CO[f]);
    mulEdge(a, BASIC_EP[f], BASIC_EO[f]);
  }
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
    let ori = 0;
    while (ori < 3 && s[CF[i][ori]] !== 'U' && s[CF[i][ori]] !== 'D') ori++;
    const c0 = s[CF[i][ori]], c1 = s[CF[i][(ori + 1) % 3]], c2 = s[CF[i][(ori + 2) % 3]];
    c.cp[i] = CC.indexOf(c0 + c1 + c2);
    c.co[i] = ori;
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

// ---------------------------------------------------------------- combinatorics
const CNK = Array.from({ length: 13 }, () => new Int32Array(13));
for (let n = 0; n <= 12; n++) {
  CNK[n][0] = 1;
  for (let k = 1; k <= n; k++) CNK[n][k] = CNK[n - 1][k - 1] + CNK[n - 1][k];
}

function getPerm4(v: Int8Array): number {
  let idx = 0;
  for (let i = 0; i < 4; i++) {
    let c = 0;
    for (let j = i + 1; j < 4; j++) if (v[j] < v[i]) c++;
    idx = idx * (4 - i) + c;
  }
  return idx;
}
function setPerm4(idx: number, out: Int8Array) {
  let used = 0;
  let div = 6;
  for (let i = 0; i < 4; i++) {
    let q = (idx / div) | 0;
    idx %= div;
    if (i < 3) div = (div / (3 - i)) | 0;
    let v = 0;
    while (true) {
      if (!(used & (1 << v))) {
        if (q === 0) break;
        q--;
      }
      v++;
    }
    used |= 1 << v;
    out[i] = v;
  }
}
function getPerm8(v: ArrayLike<number>): number {
  let idx = 0;
  for (let i = 0; i < 8; i++) {
    let c = 0;
    for (let j = i + 1; j < 8; j++) if (v[j] < v[i]) c++;
    idx = idx * (8 - i) + c;
  }
  return idx;
}
function setPerm8(idx: number, out: Uint8Array) {
  let used = 0;
  let div = 5040;
  for (let i = 0; i < 8; i++) {
    let q = (idx / div) | 0;
    idx %= div;
    if (i < 7) div = (div / (7 - i)) | 0;
    let v = 0;
    while (true) {
      if (!(used & (1 << v))) {
        if (q === 0) break;
        q--;
      }
      v++;
    }
    used |= 1 << v;
    out[i] = v;
  }
}

const tmp4 = new Int8Array(4);
function getEdge4(ep: Uint8Array, start: number): number {
  let comb = 0, k = 0;
  for (let j = 11; j >= 0; j--) {
    const v = ep[j] - start;
    if (v >= 0 && v < 4) {
      comb += CNK[11 - j][k + 1];
      tmp4[3 - k] = v;
      k++;
    }
  }
  return comb * 24 + getPerm4(tmp4);
}
function setEdge4(ep: Uint8Array, idx: number, start: number) {
  let comb = (idx / 24) | 0;
  setPerm4(idx % 24, tmp4);
  ep.fill(255);
  let k = 3;
  for (let j = 0; j < 12; j++) {
    const c = CNK[11 - j][k + 1];
    if (comb >= c) {
      comb -= c;
      ep[j] = start + tmp4[3 - k];
      k--;
      if (k < 0) break;
    }
  }
}
function getCorn4(cp: Uint8Array, start: number): number {
  let comb = 0, k = 0;
  for (let j = 0; j < 8; j++) {
    const v = cp[j] - start;
    if (v >= 0 && v < 4) {
      comb += CNK[j][k + 1];
      tmp4[k] = v;
      k++;
    }
  }
  return comb * 24 + getPerm4(tmp4);
}
function setCorn4(cp: Uint8Array, idx: number, start: number) {
  let comb = (idx / 24) | 0;
  setPerm4(idx % 24, tmp4);
  cp.fill(255);
  let k = 3;
  for (let j = 7; j >= 0; j--) {
    const c = CNK[j][k + 1];
    if (comb >= c) {
      comb -= c;
      cp[j] = start + tmp4[k];
      k--;
      if (k < 0) break;
    }
  }
}
function getComb8(p: ArrayLike<number>): number {
  let comb = 0, k = 0;
  for (let j = 0; j < 8; j++) {
    if (p[j] < 4) { comb += CNK[j][k + 1]; k++; }
  }
  return comb;
}
function getTwist(co: Uint8Array): number {
  let v = 0;
  for (let i = 0; i < 7; i++) v = v * 3 + co[i];
  return v;
}
function setTwist(co: Uint8Array, v: number) {
  let p = 0;
  for (let i = 6; i >= 0; i--) { const o = v % 3; v = (v / 3) | 0; co[i] = o; p += o; }
  co[7] = (3 - (p % 3)) % 3;
}
function getFlip(eo: Uint8Array): number {
  let v = 0;
  for (let i = 0; i < 11; i++) v = (v << 1) | eo[i];
  return v;
}
function setFlip(eo: Uint8Array, v: number) {
  let p = 0;
  for (let i = 10; i >= 0; i--) { const o = v & 1; v >>= 1; eo[i] = o; p ^= o; }
  eo[11] = p;
}

// ---------------------------------------------------------------- 48 symmetries (3D facelets)
const SYM_P: Int8Array[] = [];
const SYM_C: Int8Array[] = [];
const symMove = new Int8Array(48 * 18);
const symInv48 = new Int8Array(48);
const symMult16 = new Int8Array(16 * 16);
const d4hCP = new Int8Array(16 * 8);
const d4hEP = new Int8Array(16 * 12);
const d4hMir = new Int8Array(16);

function initSym() {
  const fpos: number[][] = [], fnrm: number[][] = [];
  for (let f = 0; f < 6; f++) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    if (f === 0) { fpos.push([c - 1, 1, r - 1]); fnrm.push([0, 1, 0]); }
    else if (f === 1) { fpos.push([1, 1 - r, 1 - c]); fnrm.push([1, 0, 0]); }
    else if (f === 2) { fpos.push([c - 1, 1 - r, 1]); fnrm.push([0, 0, 1]); }
    else if (f === 3) { fpos.push([c - 1, -1, 1 - r]); fnrm.push([0, -1, 0]); }
    else if (f === 4) { fpos.push([-1, 1 - r, c - 1]); fnrm.push([-1, 0, 0]); }
    else { fpos.push([1 - c, 1 - r, -1]); fnrm.push([0, 0, -1]); }
  }
  const fkey = (p: number[], n: number[]) => `${p[0]},${p[1]},${p[2]}|${n[0]},${n[1]},${n[2]}`;
  const fmap = new Map<string, number>();
  for (let i = 0; i < 54; i++) fmap.set(fkey(fpos[i], fnrm[i]), i);
  const mk = (fn: (v: number[]) => number[]) => {
    const P = new Int8Array(54), C = new Int8Array(6);
    for (let i = 0; i < 54; i++) P[i] = fmap.get(fkey(fn(fpos[i]), fn(fnrm[i])))!;
    for (let f = 0; f < 6; f++) C[f] = (P[9 * f + 4] / 9) | 0;
    return { P, C };
  };
  const comp = (a: { P: Int8Array; C: Int8Array }, b: { P: Int8Array; C: Int8Array }) => {
    const P = new Int8Array(54), C = new Int8Array(6);
    for (let i = 0; i < 54; i++) P[i] = a.P[b.P[i]];
    for (let f = 0; f < 6; f++) C[f] = a.C[b.C[f]];
    return { P, C };
  };
  const ID = mk(v => v);
  const S_URF3 = mk(([x, y, z]) => [y, z, x]);
  const S_F2 = mk(([x, y, z]) => [-x, -y, z]);
  const S_U4 = mk(([x, y, z]) => [-z, y, x]);
  const S_LR2 = mk(([x, y, z]) => [-x, y, z]);
  let a = ID;
  for (let u3 = 0; u3 < 3; u3++) {
    let b = a;
    for (let f2 = 0; f2 < 2; f2++) {
      let c = b;
      for (let u4 = 0; u4 < 4; u4++) {
        let d = c;
        for (let lr2 = 0; lr2 < 2; lr2++) {
          SYM_P.push(d.P); SYM_C.push(d.C);
          d = comp(d, S_LR2);
        }
        c = comp(c, S_U4);
      }
      b = comp(b, S_F2);
    }
    a = comp(a, S_URF3);
  }
  const sameP = (p1: Int8Array, p2: Int8Array) => {
    for (let i = 0; i < 54; i++) if (p1[i] !== p2[i]) return false;
    return true;
  };
  for (let i = 0; i < 48; i++) {
    const invP = new Int8Array(54);
    for (let k = 0; k < 54; k++) invP[SYM_P[i][k]] = k;
    for (let j = 0; j < 48; j++) if (sameP(SYM_P[j], invP)) { symInv48[i] = j; break; }
  }
  for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
    const p = new Int8Array(54);
    for (let k = 0; k < 54; k++) p[k] = SYM_P[i][SYM_P[j][k]];
    for (let r = 0; r < 16; r++) if (sameP(SYM_P[r], p)) { symMult16[i * 16 + j] = r; break; }
  }
  const moveStr: string[] = [];
  for (let m = 0; m < 18; m++) moveStr.push(toFacelets(turnCube(idCube(), m)));
  for (let s = 0; s < 48; s++) for (let m = 0; m < 18; m++) {
    symMove[s * 18 + m] = moveStr.indexOf(conjFacelets(moveStr[m], s));
  }
  // Extract corner/edge slot maps for D4h (s in 0..15)
  for (let s = 0; s < 16; s++) {
    d4hMir[s] = s & 1;
    const P = SYM_P[s];
    for (let ci = 0; ci < 8; ci++) {
      const f0 = P[CF[ci][0]];
      for (let cj = 0; cj < 8; cj++) if (CF[cj][0] === f0) { d4hCP[s * 8 + ci] = cj; break; }
    }
    for (let ei = 0; ei < 12; ei++) {
      const f0 = P[EF[ei][0]], f1 = P[EF[ei][1]];
      for (let ej = 0; ej < 12; ej++) if ((EF[ej][0] === f0 && EF[ej][1] === f1) || (EF[ej][0] === f1 && EF[ej][1] === f0)) { d4hEP[s * 12 + ei] = ej; break; }
    }
  }
}
function conjFacelets(str: string, s: number): string {
  const P = SYM_P[s], C = SYM_C[s];
  const out = new Array<string>(54);
  for (let i = 0; i < 54; i++) out[P[i]] = FACES[C[FACES.indexOf(str[i])]];
  return out.join('');
}

// ---------------------------------------------------------------- move & sym & pruning tables
const N_TWIST = 2187, N_FLIP = 2048, N_SLICE = 495, N_EDGE4 = 11880, N_CORN4 = 1680;
const N_PERM8 = 40320, N_MPERM = 24, N_COMB8 = 70;
const N_TWIST_SYM = 168, N_FLIP_SYM = 336, N_PERM8_SYM = 2768;

const MOVES2 = new Int8Array([0, 1, 2, 4, 7, 9, 10, 11, 13, 16]); // U,U2,U',R2,F2,D,D2,D',L2,B2
const IN_M2 = new Uint8Array(18);
for (let i = 0; i < 10; i++) IN_M2[MOVES2[i]] = 1;
const NON_M2 = new Int8Array([3, 5, 6, 8, 12, 14, 15, 17]); // R,R',F,F',L,L',B,B'

const NEXT1 = Array.from({ length: 7 }, (_, last) => {
  const a: number[] = [];
  for (let f = 0; f < 6; f++) if (last === 6 || (f !== last && f !== last - 3)) for (let p = 0; p < 3; p++) a.push(f * 3 + p);
  return Int8Array.from(a);
});
const NEXT1_LAST = Array.from({ length: 7 }, (_, last) => {
  const a: number[] = [];
  for (let i = 0; i < 8; i++) {
    const m = NON_M2[i], f = (m / 3) | 0;
    if (last === 6 || (f !== last && f !== last - 3)) a.push(m);
  }
  return Int8Array.from(a);
});
const NEXT2 = Array.from({ length: 7 }, (_, last) => {
  const a: number[] = [];
  for (let i = 0; i < 10; i++) {
    const f = (MOVES2[i] / 3) | 0;
    if (last === 6 || (f !== last && f !== last - 3)) a.push(i);
  }
  return Int8Array.from(a);
});
// At P1 -> P2 boundary, only forbid same face (allow L then R2 so we don't miss it at current d1)
const NEXT2_BOUND = Array.from({ length: 7 }, (_, last) => {
  const a: number[] = [];
  for (let i = 0; i < 10; i++) {
    const f = (MOVES2[i] / 3) | 0;
    if (last === 6 || f !== last) a.push(i);
  }
  return Int8Array.from(a);
});

const twistMove = new Uint16Array(N_TWIST * 18);
const flipMove = new Uint16Array(N_FLIP * 18);
const edge4Move = new Uint16Array(N_EDGE4 * 18);
const sliceMove = new Uint16Array(N_SLICE * 18);
const corn4Move = new Uint16Array(N_CORN4 * 18);
const cpermMove2 = new Uint16Array(N_PERM8 * 10);
const epermMove2 = new Uint16Array(N_PERM8 * 10);
const mpermMove2 = new Uint8Array(N_MPERM * 10);

const comb12to8 = new Int8Array(N_SLICE).fill(-1);
const merge8 = new Uint16Array(N_COMB8 * 24 * 24);
const perm8ToComb = new Uint8Array(N_PERM8);

// D4h (16-sym) & D2h (8-sym) conjugation & sym tables
const D2H = new Int8Array([0, 1, 4, 5, 8, 9, 12, 13]);
const twistConj = new Uint16Array(N_TWIST * 16);
const flipConj8 = new Uint16Array(N_FLIP * 8);
const sliceConj = new Uint16Array(N_SLICE * 16);
const cpermConj = new Uint16Array(N_PERM8 * 16);
const epermConj = new Uint16Array(N_PERM8 * 16);
const mpermConj = new Uint8Array(N_MPERM * 16);
const ccombConj = new Uint8Array(N_COMB8 * 16);
const ecombConj = new Uint8Array(N_COMB8 * 16);

const twist2sym = new Uint16Array(N_TWIST);
const twistRep = new Uint16Array(N_TWIST_SYM);
const twistSelf = new Uint16Array(N_TWIST_SYM);

const flip2sym = new Uint16Array(N_FLIP);
const flipRep = new Uint16Array(N_FLIP_SYM);
const flipSelf = new Uint16Array(N_FLIP_SYM);

const cperm2sym = new Uint16Array(N_PERM8);
const cpermRep = new Uint16Array(N_PERM8_SYM);
const cpermSelf = new Uint16Array(N_PERM8_SYM);

const eperm2sym = new Uint16Array(N_PERM8);
const epermRep = new Uint16Array(N_PERM8_SYM);
const epermSelf = new Uint16Array(N_PERM8_SYM);

// Pruning tables
const prunSliceTwist = new Uint8Array(N_TWIST_SYM * N_SLICE);
const prunSliceFlip = new Uint8Array(N_FLIP_SYM * N_SLICE);
const prunTwistFlip = new Uint8Array(N_FLIP_SYM * N_TWIST);
const prunCPermMPerm = new Uint8Array(N_PERM8_SYM * N_MPERM);
const prunEPermMPerm = new Uint8Array(N_PERM8_SYM * N_MPERM);
const prunCPermEComb = new Uint8Array(N_PERM8_SYM * N_COMB8);
const prunEPermCComb = new Uint8Array(N_PERM8_SYM * N_COMB8);

function buildSymClasses(
  N: number, nSym: number, conj: Uint16Array,
  raw2sym: Uint16Array, rep: Uint16Array, self: Uint16Array
) {
  raw2sym.fill(65535);
  let cls = 0;
  for (let x = 0; x < N; x++) {
    if (raw2sym[x] !== 65535) continue;
    rep[cls] = x;
    let smask = 0;
    for (let s = 0; s < nSym; s++) {
      const y = conj[x * nSym + s];
      if (y === x) smask |= 1 << s;
      // Want raw2sym[y] to hold sInv such that conj[y * nSym + sInv] === x!
      if (raw2sym[y] === 65535) {
        // Find inverse index inside 0..nSym-1
        const realS = nSym === 16 ? s : D2H[s];
        const realInv = symInv48[realS];
        const invIdx = nSym === 16 ? realInv : D2H.indexOf(realInv);
        raw2sym[y] = (cls << 4) | invIdx;
      }
    }
    self[cls] = smask;
    cls++;
  }
}

function bfsPrun(
  prun: Uint8Array, nCls: number, nY: number, nSym: number, nMoves: number,
  rep: Uint16Array, raw2sym: Uint16Array, self: Uint16Array,
  xMove: Uint16Array, yMove: ArrayLike<number>, yConj: ArrayLike<number>,
  moveMap?: Int8Array
) {
  prun.fill(255);
  prun[0] = 0;
  const total = nCls * nY;
  const q = new Int32Array(total);
  let head = 0, tail = 0;
  q[tail++] = 0;
  while (head < tail) {
    const cur = q[head++];
    const d1 = prun[cur] + 1;
    const c = (cur / nY) | 0;
    const y = cur - c * nY;
    const x = rep[c];
    const xBase = x * (moveMap ? 18 : nMoves);
    const yBase = y * (moveMap ? 18 : nMoves);
    for (let mi = 0; mi < nMoves; mi++) {
      const m = moveMap ? moveMap[mi] : mi;
      const nx = xMove[xBase + m];
      const ny = yMove[yBase + m];
      const cs = raw2sym[nx];
      const nc = cs >>> 4;
      const ns = cs & 15;
      const cy = yConj[ny * nSym + ns];
      const nIdx = nc * nY + cy;
      if (prun[nIdx] === 255) {
        prun[nIdx] = d1;
        q[tail++] = nIdx;
        let sm = self[nc];
        if (sm > 1) {
          for (let s = 1; s < nSym; s++) {
            if (sm & (1 << s)) {
              const sIdx = nc * nY + yConj[cy * nSym + s];
              if (prun[sIdx] === 255) {
                prun[sIdx] = d1;
                q[tail++] = sIdx;
              }
            }
          }
        }
      }
    }
  }
}

function initTables() {
  initSym();
  const c = idCube();

  // Move tables: twist, flip
  for (let i = 0; i < N_TWIST; i++) {
    setTwist(c.co, i);
    for (let f = 0; f < 6; f++) {
      for (let p = 0; p < 3; p++) {
        mulCorner(c, BASIC_CP[f], BASIC_CO[f]);
        twistMove[i * 18 + f * 3 + p] = getTwist(c.co);
      }
      mulCorner(c, BASIC_CP[f], BASIC_CO[f]);
    }
  }
  for (let i = 0; i < N_FLIP; i++) {
    setFlip(c.eo, i);
    for (let f = 0; f < 6; f++) {
      for (let p = 0; p < 3; p++) {
        mulEdge(c, BASIC_EP[f], BASIC_EO[f]);
        flipMove[i * 18 + f * 3 + p] = getFlip(c.eo);
      }
      mulEdge(c, BASIC_EP[f], BASIC_EO[f]);
    }
  }
  // edge4Move & sliceMove
  for (let i = 0; i < N_EDGE4; i++) {
    setEdge4(c.ep, i, 8);
    for (let f = 0; f < 6; f++) {
      for (let p = 0; p < 3; p++) {
        mulEdge(c, BASIC_EP[f], BASIC_EO[f]);
        edge4Move[i * 18 + f * 3 + p] = getEdge4(c.ep, 8);
      }
      mulEdge(c, BASIC_EP[f], BASIC_EO[f]);
    }
  }
  for (let i = 0; i < N_SLICE; i++) {
    for (let m = 0; m < 18; m++) sliceMove[i * 18 + m] = (edge4Move[i * 24 * 18 + m] / 24) | 0;
  }
  // corn4Move
  for (let i = 0; i < N_CORN4; i++) {
    setCorn4(c.cp, i, 0);
    for (let f = 0; f < 6; f++) {
      for (let p = 0; p < 3; p++) {
        mulCorner(c, BASIC_CP[f], BASIC_CO[f]);
        corn4Move[i * 18 + f * 3 + p] = getCorn4(c.cp, 0);
      }
      mulCorner(c, BASIC_CP[f], BASIC_CO[f]);
    }
  }
  // comb12to8 & merge8 & perm8ToComb
  const epTmp = new Uint8Array(12);
  for (let s = 0; s < N_SLICE; s++) {
    setEdge4(epTmp, s * 24, 0);
    if (epTmp[8] === 255 && epTmp[9] === 255 && epTmp[10] === 255 && epTmp[11] === 255) {
      let c8 = 0, k = 0;
      for (let j = 0; j < 8; j++) if (epTmp[j] !== 255) { c8 += CNK[j][k + 1]; k++; }
      comb12to8[s] = c8;
    }
  }
  const p8 = new Uint8Array(8);
  const pA = new Int8Array(4), pB = new Int8Array(4);
  for (let comb = 0; comb < N_COMB8; comb++) {
    // Decode which 4 slots in 0..7 are A
    let rem = comb, k = 3;
    const isA = new Uint8Array(8);
    for (let j = 7; j >= 0; j--) {
      const cc = CNK[j][k + 1];
      if (rem >= cc) { rem -= cc; isA[j] = 1; k--; if (k < 0) break; }
    }
    for (let a = 0; a < 24; a++) {
      setPerm4(a, pA);
      for (let b = 0; b < 24; b++) {
        setPerm4(b, pB);
        let ia = 0, ib = 0;
        for (let j = 0; j < 8; j++) p8[j] = isA[j] ? pA[ia++] : 4 + pB[ib++];
        merge8[(comb * 24 + a) * 24 + b] = getPerm8(p8);
      }
    }
  }
  // Phase-2 move tables: cpermMove2, epermMove2, mpermMove2 & perm8ToComb
  const c2 = idCube();
  for (let i = 0; i < N_PERM8; i++) {
    setPerm8(i, p8);
    perm8ToComb[i] = getComb8(p8);
    for (let mi = 0; mi < 10; mi++) {
      const m = MOVES2[mi];
      c2.cp.set(p8);
      c2.ep.set(p8);
      const f = (m / 3) | 0, p = m % 3;
      for (let k = 0; k <= p; k++) {
        mulCorner(c2, BASIC_CP[f], BASIC_CO[f]);
        mulEdge(c2, BASIC_EP[f], BASIC_EO[f]);
      }
      cpermMove2[i * 10 + mi] = getPerm8(c2.cp);
      epermMove2[i * 10 + mi] = getPerm8(c2.ep);
    }
  }
  for (let i = 0; i < N_MPERM; i++) {
    for (let mi = 0; mi < 10; mi++) mpermMove2[i * 10 + mi] = edge4Move[i * 18 + MOVES2[mi]];
  }

  // Conjugation tables using D4h slot permutations!
  const tmp8 = new Uint8Array(8), tmp12 = new Uint8Array(12);
  // twistConj (16 syms)
  for (let i = 0; i < N_TWIST; i++) {
    setTwist(c.co, i);
    for (let s = 0; s < 16; s++) {
      const mir = d4hMir[s], base = s * 8;
      for (let j = 0; j < 8; j++) {
        const o = c.co[j];
        tmp8[d4hCP[base + j]] = mir && o ? 3 - o : o;
      }
      twistConj[i * 16 + s] = getTwist(tmp8);
    }
  }
  // flipConj8 (8 D2h syms)
  for (let i = 0; i < N_FLIP; i++) {
    setFlip(c.eo, i);
    for (let si = 0; si < 8; si++) {
      const base = D2H[si] * 12;
      for (let j = 0; j < 12; j++) tmp12[d4hEP[base + j]] = c.eo[j];
      flipConj8[i * 8 + si] = getFlip(tmp12);
    }
  }
  // sliceConj (16 syms)
  for (let i = 0; i < N_SLICE; i++) {
    setEdge4(c.ep, i * 24, 8);
    for (let s = 0; s < 16; s++) {
      const base = s * 12;
      tmp12.fill(0);
      for (let j = 0; j < 12; j++) if (c.ep[j] !== 255) tmp12[d4hEP[base + j]] = 8;
      let comb = 0, k = 0;
      for (let j = 11; j >= 0; j--) if (tmp12[j] === 8) { comb += CNK[11 - j][k + 1]; k++; }
      sliceConj[i * 16 + s] = comb;
    }
  }
  // cpermConj, epermConj (16 syms)
  for (let i = 0; i < N_PERM8; i++) {
    setPerm8(i, p8);
    for (let s = 0; s < 16; s++) {
      const cb = s * 8, eb = s * 12;
      for (let j = 0; j < 8; j++) tmp8[d4hCP[cb + j]] = d4hCP[cb + p8[j]];
      cpermConj[i * 16 + s] = getPerm8(tmp8);
      for (let j = 0; j < 8; j++) tmp8[d4hEP[eb + j]] = d4hEP[eb + p8[j]];
      epermConj[i * 16 + s] = getPerm8(tmp8);
    }
  }
  // mpermConj (16 syms)
  for (let i = 0; i < N_MPERM; i++) {
    setPerm4(i, pA);
    for (let s = 0; s < 16; s++) {
      const eb = s * 12;
      for (let j = 0; j < 4; j++) pB[d4hEP[eb + 8 + j] - 8] = d4hEP[eb + 8 + pA[j]] - 8;
      mpermConj[i * 16 + s] = getPerm4(pB);
    }
  }
  // ccombConj, ecombConj (16 syms)
  for (let comb = 0; comb < N_COMB8; comb++) {
    let rem = comb, k = 3;
    const isU = new Uint8Array(8);
    for (let j = 7; j >= 0; j--) {
      const cc = CNK[j][k + 1];
      if (rem >= cc) { rem -= cc; isU[j] = 1; k--; if (k < 0) break; }
    }
    for (let s = 0; s < 16; s++) {
      const flipUD = s >= 8 ? 1 : 0; // S_F2 swaps U <-> D
      const cb = s * 8, eb = s * 12;
      tmp8.fill(4);
      for (let j = 0; j < 8; j++) if ((isU[j] ^ flipUD) === 1) tmp8[d4hCP[cb + j]] = 0;
      ccombConj[comb * 16 + s] = getComb8(tmp8);
      tmp8.fill(4);
      for (let j = 0; j < 8; j++) if ((isU[j] ^ flipUD) === 1) tmp8[d4hEP[eb + j]] = 0;
      ecombConj[comb * 16 + s] = getComb8(tmp8);
    }
  }

  // Build symmetry classes
  buildSymClasses(N_TWIST, 16, twistConj, twist2sym, twistRep, twistSelf);
  buildSymClasses(N_FLIP, 8, flipConj8, flip2sym, flipRep, flipSelf);
  buildSymClasses(N_PERM8, 16, cpermConj, cperm2sym, cpermRep, cpermSelf);
  buildSymClasses(N_PERM8, 16, epermConj, eperm2sym, epermRep, epermSelf);

  // Build D2h slices of sliceConj and twistConj for flipSym8 tables
  const sliceConj8 = new Uint16Array(N_SLICE * 8);
  for (let i = 0; i < N_SLICE; i++) for (let si = 0; si < 8; si++) sliceConj8[i * 8 + si] = sliceConj[i * 16 + D2H[si]];
  const twistConj8 = new Uint16Array(N_TWIST * 8);
  for (let i = 0; i < N_TWIST; i++) for (let si = 0; si < 8; si++) twistConj8[i * 8 + si] = twistConj[i * 16 + D2H[si]];

  // Phase 1 pruning tables
  bfsPrun(prunSliceTwist, N_TWIST_SYM, N_SLICE, 16, 18, twistRep, twist2sym, twistSelf, twistMove, sliceMove, sliceConj);
  bfsPrun(prunSliceFlip, N_FLIP_SYM, N_SLICE, 8, 18, flipRep, flip2sym, flipSelf, flipMove, sliceMove, sliceConj8);
  bfsPrun(prunTwistFlip, N_FLIP_SYM, N_TWIST, 8, 18, flipRep, flip2sym, flipSelf, flipMove, twistMove, twistConj8);
  // Remap low 4 bits of flip2sym directly to D4h sym index (0..15) to avoid D2H[] lookup in hot loop
  for (let i = 0; i < N_FLIP; i++) flip2sym[i] = (flip2sym[i] & ~15) | D2H[flip2sym[i] & 15];

  // Phase 2 pruning tables
  const combMoveC = new Uint8Array(N_COMB8 * 10);
  const combMoveE = new Uint8Array(N_COMB8 * 10);
  for (let comb = 0; comb < N_COMB8; comb++) {
    const p = merge8[comb * 576];
    for (let mi = 0; mi < 10; mi++) {
      combMoveC[comb * 10 + mi] = perm8ToComb[cpermMove2[p * 10 + mi]];
      combMoveE[comb * 10 + mi] = perm8ToComb[epermMove2[p * 10 + mi]];
    }
  }
  bfsPrun(prunCPermMPerm, N_PERM8_SYM, N_MPERM, 16, 10, cpermRep, cperm2sym, cpermSelf, cpermMove2, mpermMove2, mpermConj);
  bfsPrun(prunEPermMPerm, N_PERM8_SYM, N_MPERM, 16, 10, epermRep, eperm2sym, epermSelf, epermMove2, mpermMove2, mpermConj);
  bfsPrun(prunCPermEComb, N_PERM8_SYM, N_COMB8, 16, 10, cpermRep, cperm2sym, cpermSelf, cpermMove2, combMoveE, ecombConj);
  bfsPrun(prunEPermCComb, N_PERM8_SYM, N_COMB8, 16, 10, epermRep, eperm2sym, epermSelf, epermMove2, combMoveC, ccombConj);
}

function dist1(twist: number, flip: number, slice: number): number {
  const fs = flip2sym[flip];
  const fcls = fs >>> 4, fsym = fs & 15;
  let d = prunTwistFlip[fcls * N_TWIST + twistConj[twist * 16 + fsym]];
  let t = prunSliceFlip[fcls * N_SLICE + sliceConj[slice * 16 + fsym]];
  if (t > d) d = t;
  const ts = twist2sym[twist];
  t = prunSliceTwist[(ts >>> 4) * N_SLICE + sliceConj[slice * 16 + (ts & 15)]];
  return t > d ? t : d;
}

function dist2(cp: number, ep: number, mp: number): number {
  const cs = cperm2sym[cp];
  const cc = cs >>> 4, csym = cs & 15;
  const es = eperm2sym[ep];
  const ec = es >>> 4, esym = es & 15;
  let d = prunCPermEComb[cc * N_COMB8 + ecombConj[perm8ToComb[ep] * 16 + csym]];
  let t = prunEPermCComb[ec * N_COMB8 + ccombConj[perm8ToComb[cp] * 16 + esym]];
  if (t > d) d = t;
  t = prunCPermMPerm[cc * N_MPERM + mpermConj[mp * 16 + csym]];
  if (t > d) d = t;
  t = prunEPermMPerm[ec * N_MPERM + mpermConj[mp * 16 + esym]];
  return t > d ? t : d;
}

interface View {
  invSym: number;
  inv: number;
  twist0: number;
  flip0: number;
  e40: number;
  slice0: number;
  u40: number;
  d40: number;
  uc40: number;
  dc40: number;
  minD1: number;
}

function makeView(faceStr: string, axis: number, inv: number): View {
  const sym = axis * 16;
  let c = fromFacelets(sym === 0 ? faceStr : conjFacelets(faceStr, sym));
  if (inv) c = invCube(c);
  const twist0 = getTwist(c.co);
  const flip0 = getFlip(c.eo);
  const e40 = getEdge4(c.ep, 8);
  const slice0 = (e40 / 24) | 0;
  return {
    invSym: symInv48[sym],
    inv,
    twist0,
    flip0,
    e40,
    slice0,
    u40: getEdge4(c.ep, 0),
    d40: getEdge4(c.ep, 4),
    uc40: getCorn4(c.cp, 0),
    dc40: getCorn4(c.cp, 4),
    minD1: dist1(twist0, flip0, slice0),
  };
}

function mapSolution(path: Int8Array, len: number, invSym: number, inv: number): number[] {
  const out = new Array<number>(len);
  const sBase = invSym * 18;
  if (!inv) {
    for (let i = 0; i < len; i++) out[i] = symMove[sBase + path[i]];
  } else {
    for (let i = 0; i < len; i++) {
      const m = path[len - 1 - i];
      const invM = ((m / 3) | 0) * 3 + (2 - (m % 3));
      out[i] = symMove[sBase + invM];
    }
  }
  return out;
}

function verify(orig: Cubie, moves: number[]): boolean {
  const c = cloneCube(orig);
  for (let i = 0; i < moves.length; i++) turnCube(c, moves[i]);
  return isSolved(c);
}

// ---------------------------------------------------------------- 6-view interleaved solver (Slice 2)
function solveSixViews(origCube: Cubie, faceStr: string, nodeBudget: number): { moves: number[]; spent: number } {
  if (isSolved(origCube)) return { moves: [], spent: 0 };
  const views: View[] = [];
  for (let axis = 0; axis < 3; axis++) {
    views.push(makeView(faceStr, axis, 0));
    views.push(makeView(faceStr, axis, 1));
  }

  const path = new Int8Array(32);
  let best: number[] | null = null;
  let bestLen = 25;
  let spent = 0;
  let viewLimit = 0;
  let viewHitLimit = false;
  let doneAll = false;
  let curV: View = views[0];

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
      const ncp = cpermMove2[cpB + mi];
      const nep = epermMove2[epB + mi];
      const nmp = mpermMove2[mpB + mi];
      const cs = cperm2sym[ncp], cc = cs >>> 4, csym = cs & 15;
      if (prunCPermEComb[cc * N_COMB8 + ecombConj[perm8ToComb[nep] * 16 + csym]] > nt) continue;
      const es = eperm2sym[nep], ec = es >>> 4, esym = es & 15;
      if (prunEPermCComb[ec * N_COMB8 + ccombConj[perm8ToComb[ncp] * 16 + esym]] > nt) continue;
      if (prunCPermMPerm[cc * N_MPERM + mpermConj[nmp * 16 + csym]] > nt) continue;
      if (prunEPermMPerm[ec * N_MPERM + mpermConj[nmp * 16 + esym]] > nt) continue;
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
    for (let i = 0; i < d1; i++) {
      const m = path[i];
      e4 = edge4Move[e4 * 18 + m];
      uc4 = corn4Move[uc4 * 18 + m];
      dc4 = corn4Move[dc4 * 18 + m];
    }
    const mp = e4;
    const cp = merge8[(((uc4 / 24) | 0) * 24 + (uc4 % 24)) * 24 + (dc4 % 24)];
    const cs = cperm2sym[cp], cc = cs >>> 4, csym = cs & 15;
    let d2min = prunCPermMPerm[cc * N_MPERM + mpermConj[mp * 16 + csym]];
    if (d2min > maxD2) return;

    let u4 = curV.u40, d4 = curV.d40;
    for (let i = 0; i < d1; i++) {
      const m = path[i];
      u4 = edge4Move[u4 * 18 + m];
      d4 = edge4Move[d4 * 18 + m];
    }
    const ep = merge8[(comb12to8[(u4 / 24) | 0] * 24 + (u4 % 24)) * 24 + (d4 % 24)];
    let t = prunCPermEComb[cc * N_COMB8 + ecombConj[perm8ToComb[ep] * 16 + csym]];
    if (t > d2min) d2min = t;
    if (d2min > maxD2) return;
    const es = eperm2sym[ep], ec = es >>> 4, esym = es & 15;
    t = prunEPermCComb[ec * N_COMB8 + ccombConj[perm8ToComb[cp] * 16 + esym]];
    if (t > d2min) d2min = t;
    if (d2min > maxD2) return;
    t = prunEPermMPerm[ec * N_MPERM + mpermConj[mp * 16 + esym]];
    if (t > d2min) d2min = t;
    if (d2min > maxD2) return;

    if (d2min === 0) {
      if (cp === 0 && ep === 0 && mp === 0) {
        const cand = mapSolution(path, d1, curV.invSym, curV.inv);
        if (verify(origCube, cand)) {
          best = cand;
          bestLen = d1;
          if (bestLen <= 13) doneAll = true;
        }
      }
      return;
    }

    const last = d1 === 0 ? 6 : (path[d1 - 1] / 3) | 0;
    for (let d2 = d2min; d1 + d2 < bestLen; d2++) {
      if (phase2(d1, d2, cp, ep, mp, last, d1 > 0)) {
        const cand = mapSolution(path, d1 + d2, curV.invSym, curV.inv);
        if (verify(origCube, cand)) {
          best = cand;
          bestLen = d1 + d2;
          if (bestLen <= 13) doneAll = true;
        }
        return;
      }
      if (viewHitLimit) return;
    }
  }

  function phase1(depth: number, togo: number, twist: number, flip: number, slice: number, last: number) {
    if (++spent > viewLimit) { viewHitLimit = true; return; }
    const tB = twist * 18, fB = flip * 18, sB = slice * 18;
    if (togo === 1) {
      const next = NEXT1_LAST[last];
      for (let k = 0; k < next.length; k++) {
        const m = next[k];
        if (twistMove[tB + m] === 0 && flipMove[fB + m] === 0 && sliceMove[sB + m] === 0) {
          path[depth] = m;
          startPhase2(depth + 1);
          if (viewHitLimit || doneAll || depth + 1 >= bestLen) return;
        }
      }
      return;
    }
    const next = NEXT1[last];
    const nt = togo - 1;
    for (let k = 0; k < next.length; k++) {
      const m = next[k];
      const ntTwist = twistMove[tB + m];
      const ntFlip = flipMove[fB + m];
      const fs = flip2sym[ntFlip];
      const fcls = fs >>> 4, fsym = fs & 15;
      if (prunTwistFlip[fcls * N_TWIST + twistConj[ntTwist * 16 + fsym]] > nt) continue;
      const ntSlice = sliceMove[sB + m];
      if (prunSliceFlip[fcls * N_SLICE + sliceConj[ntSlice * 16 + fsym]] > nt) continue;
      const ts = twist2sym[ntTwist];
      if (prunSliceTwist[(ts >>> 4) * N_SLICE + sliceConj[ntSlice * 16 + (ts & 15)]] > nt) continue;
      if (nt === 1 && ntTwist === 0 && ntFlip === 0 && ntSlice === 0) continue;
      if (nt === 2 && ntTwist === 0 && ntFlip === 0 && ntSlice === 0) continue;
      path[depth] = m;
      phase1(depth + 1, nt, ntTwist, ntFlip, ntSlice, (m / 3) | 0);
      if (viewHitLimit || doneAll || depth + togo >= bestLen) return;
    }
  }

  const active = new Uint8Array(6).fill(1);
  let activeCount = 6;

  for (let d1 = 0; d1 < bestLen && !doneAll && activeCount > 0 && spent < nodeBudget; d1++) {
    let remAct = activeCount;
    for (let vi = 0; vi < 6 && !doneAll && spent < nodeBudget; vi++) {
      if (!active[vi]) continue;
      const v = views[vi];
      curV = v;
      if (v.minD1 > d1) { remAct--; continue; }
      viewLimit = spent + Math.ceil((nodeBudget - spent) / remAct);
      viewHitLimit = false;
      if (d1 === 0) {
        if (v.twist0 === 0 && v.flip0 === 0 && v.slice0 === 0) startPhase2(0);
      } else {
        phase1(0, d1, v.twist0, v.flip0, v.slice0, 6);
      }
      if (viewHitLimit) {
        active[vi] = 0;
        activeCount--;
      }
      remAct--;
    }
  }

  return { moves: best ?? [], spent };
}

// ---------------------------------------------------------------- main
initTables();
const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const ids = readdirSync(I).sort();
const PER_CUBE_BUDGET = 4_000_000;
let pool = 0;

for (const id of ids) {
  const faceStr = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const cube = fromFacelets(faceStr);
  const budget = PER_CUBE_BUDGET + pool;
  let { moves, spent } = solveSixViews(cube, faceStr, budget);
  if (moves.length === 0 && !isSolved(cube) || !verify(cube, moves)) {
    moves = solveSixViews(cube, faceStr, 50_000_000).moves;
  }
  pool = Math.max(0, budget - spent);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}
