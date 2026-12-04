/* GR3 and GR4 save packer (mode 0 and 1), the context-mixing model and arithmetic coder of js/core/01b-savepack.js written in C for WebAssembly.
   It must give exactly the same bits as the JavaScript model (the format is the same: a save packed by either is read by either), so every
   step below is a line-for-line copy of the JS, in 32-bit integer arithmetic. Build: bash tools/wasm/build.sh (clang, no libraries). */
typedef unsigned char u8; typedef unsigned short u16; typedef unsigned int u32; typedef int i32; typedef long long i64; typedef unsigned long long u64;

#define TB 19
#define TSZ (1 << TB)
#define NCTX 8
#define NIN (NCTX + 2)
#define LIMIT_N 127
#define APMR 6
#define LR3 6      /* GR3: mixer learning rate */
#define LR4P 96    /* GR4: while reading the primer */
#define LR4D 192   /* GR4: while coding the save (the mixer has to learn the save quickly) */
#define MINLEN 6
#define MTB 18
#define BUFMAX ((1 << 20) + (1 << 16))
#define OFF2 (256 + 65536)
#define TOTAL (OFF2 + (NCTX - 2) * TSZ)

static u32 tp[TOTAL];
static i32 mixW[256 * NIN], mixW2[1024 * NIN];
static u16 apm1[65536 * 33], apm2[65536 * 33];
static u16 mmp[64];
static i32 mtab[1 << MTB];
static u8 buf[BUFMAX];
static i32 base[NCTX], idx[NCTX], x[NIN], stk[64];
static u32 hs[NCTX];
static i32 OFF[NCTX];
static i32 RATE[256];
static short stretchT[4096];
static const int squashT[33] = {1, 2, 3, 6, 10, 16, 27, 45, 73, 120, 194, 310, 488, 747, 1101, 1546, 2047, 2549, 2994, 3348, 3607, 3785, 3901, 3975, 4022, 4050, 4068, 4079, 4085, 4089, 4092, 4093, 4094};

static int dirty;
static u8 primer[1 << 16];
static u8 inbuf[BUFMAX];
static u8 outbuf[(1 << 21)];

static i32 mode, flatLeft, isFlat, lr = LR3;
static i32 pos, c0, bit, mptr, mlen, inStr, esc, sp, mi, mexp, ws, ws2, pm, pm2, a1, a2, w1;
static u32 kh, vh, vlen, lastStr, sh, c1, ph;

static i32 squash(i32 d){
  if (d > 2047) return 4095;
  if (d < -2047) return 0;
  i32 w = d & 127, i = (d >> 7) + 16;
  return (squashT[i] * (128 - w) + squashT[i + 1] * w + 64) >> 7;
}
static u32 imul(u32 a, u32 b){ return a * b; }

static void byteContexts(void){
  c1 = pos > 0 ? buf[pos - 1] : 0;
  u32 c2 = pos > 1 ? buf[pos - 2] : 0, c3 = pos > 2 ? buf[pos - 3] : 0, c4 = pos > 3 ? buf[pos - 4] : 0;
  hs[2] = imul(c1 | (c2 << 8) | 0x10000, 0x2545F491u);
  hs[3] = imul(c1 | (c2 << 8) | (c3 << 16) | 0x2000000, 0x2545F491u) ^ 0x1B873593u;
  hs[4] = imul(imul(c1 | (c2 << 8) | (c3 << 16) | (c4 << 24), 0x2545F491u) ^ 0x3C6EF372u, 0x85EBCA6Bu);
  hs[5] = imul(imul(ph ^ 0x3A9D1E57u, 0x2545F491u) + (inStr ? sh : vh) + ((u32)inStr << 1), 0x85EBCA6Bu);
  hs[6] = imul(kh + 0x1F3D5B79u, 0x2545F491u) ^ imul(vlen + 1, 0x85EBCA6Bu);
  hs[7] = imul(imul(kh ^ 0x7F4A7C15u, 0x2545F491u) + vh, 0x85EBCA6Bu) ^ imul(c1, 0x1B873593u);
}

static void reset(void){
  OFF[0] = 0; OFF[1] = 256; OFF[2] = OFF2;
  for (int i = 3; i < NCTX; i++) OFF[i] = OFF[i - 1] + TSZ;
  { int pi = 0;
    for (int xx = -2047; xx <= 2047; xx++){ int v = squash(xx); for (int i = pi; i <= v; i++) stretchT[i] = (short)xx; pi = v + 1; }
    for (int i = pi; i < 4096; i++) stretchT[i] = 2047; }
  for (int n = 0; n < 256; n++) RATE[n] = (i32)(32768.0 / (n + 1.5) + 0.5);
  for (int i = 0; i < TOTAL; i++) tp[i] = 0x80000000u;
  for (int s = 0; s < 256; s++) for (int i = 0; i < NIN; i++) mixW[s * NIN + i] = 1 << 14;
  for (int s = 0; s < 1024; s++) for (int i = 0; i < NIN; i++) mixW2[s * NIN + i] = 1 << 14;
  { u16 cv[33]; for (int j = 0; j < 33; j++) cv[j] = (u16)(squash((j - 16) * 128) * 16);
    for (int r = 0; r < 65536; r++) for (int j = 0; j < 33; j++){ apm1[r * 33 + j] = cv[j]; apm2[r * 33 + j] = cv[j]; } }
  for (int i = 0; i < 64; i++) mmp[i] = 49152;
  if (dirty){                                                                 /* the second run in one instance (the check that reads the body back): a fresh instance starts at zero, so only then clear */
    for (int i = 0; i < (1 << MTB); i++) mtab[i] = 0;
    for (int i = 0; i < BUFMAX; i++) buf[i] = 0;
    for (int i = 0; i < NCTX; i++){ hs[i] = 0; base[i] = 0; idx[i] = 0; }
    for (int i = 0; i < 64; i++) stk[i] = 0;
  }
  dirty = 1;
  pos = 0; c0 = 1; bit = 0; mptr = 0; mlen = 0; kh = 0; vh = 0; vlen = 0; inStr = 0; esc = 0; lastStr = 0; sh = 0; c1 = 0; ph = 0; sp = 0;
  flatLeft = 0; isFlat = 0;
  pm = pm2 = 2048; a1 = a2 = w1 = 0; mi = -1; mexp = 0; ws = ws2 = 0;
  byteContexts();
}

static void ctxIndex(void){
  idx[0] = c0; idx[1] = OFF[1] + ((c1 << 8) | c0);
  if ((bit & 3) == 0){
    for (int i = 2; i < NCTX; i++) base[i] = OFF[i] + (i32)((imul(hs[i] + (bit ? (u32)c0 : 0u), 0x9E3779B1u) >> (32 - TB + 4)) << 4);
  }
  i32 nib = bit < 4 ? c0 : ((c0 & ((1 << (bit - 4)) - 1)) | (1 << (bit - 4)));
  for (int i = 2; i < NCTX; i++) idx[i] = base[i] + nib;
}

static i32 predict(void){
  isFlat = mode && flatLeft > 0;
  if (isFlat) return 2048;                                                    /* GR4: the low bytes of a big number are noise: a fair coin, no learning */
  ctxIndex();
  for (int i = 0; i < NCTX; i++) x[i] = stretchT[tp[idx[i]] >> 20];
  mi = -1; x[NCTX] = 0;
  if (mlen > 0){
    i32 pb = buf[mptr];
    if (((pb | 256) >> (8 - bit)) == c0){
      mexp = (pb >> (7 - bit)) & 1; mi = mlen > 63 ? 63 : mlen;
      i32 sv = stretchT[mmp[mi] >> 4]; x[NCTX] = mexp ? sv : -sv;
    }
  }
  x[NCTX + 1] = 256;
  ws = c0 * NIN;
  ws2 = (((mlen > 31 ? 3 : mlen > 15 ? 2 : mlen > 0 ? 1 : 0) << 8) | (i32)c1) * NIN;
  i64 s1 = 0, s2 = 0;
  for (int i = 0; i < NIN; i++){ s1 += (i64)mixW[ws + i] * x[i]; s2 += (i64)mixW2[ws2 + i] * x[i]; }
  i32 d1 = (i32)(s1 >> 16), d2 = (i32)(s2 >> 16);
  d1 = d1 > 2047 ? 2047 : d1 < -2047 ? -2047 : d1; d2 = d2 > 2047 ? 2047 : d2 < -2047 ? -2047 : d2;
  pm = squash(d1); pm2 = squash(d2);
  i32 dm = (d1 + d2) >> 1, sm = dm + 2048, lo = sm >> 7, w = sm & 127;
  u32 c2 = pos > 1 ? buf[pos - 2] : 0;
  a1 = (c0 | ((i32)c1 << 8)) * 33 + lo;
  a2 = (i32)(imul((u32)c0 | (c1 << 8) | (c2 << 16), 0x9E3779B1u) >> 16) * 33 + lo; w1 = w;
  i32 p1 = (apm1[a1] * (128 - w) + apm1[a1 + 1] * w) >> 11, p2 = (apm2[a2] * (128 - w) + apm2[a2 + 1] * w) >> 11;
  i32 pr = (2 * squash(dm) + p1 + p2 + 2) >> 2;
  return pr < 1 ? 1 : pr > 4095 ? 4095 : pr;
}

static void endByte(i32 c){
  buf[pos++] = (u8)c; c0 = 1; bit = 0;
  if (inStr){
    if (esc) esc = 0; else if (c == 92) esc = 1; else if (c == 34){ inStr = 0; lastStr = sh; }
    else sh = imul(sh ^ (u32)c, 0x01000193u);
  } else if (c == 34){ inStr = 1; sh = 0x811C9DC5u; }
  if (c == 58){ kh = lastStr; vh = 0; vlen = 0; }
  else if (c == 44 || c == 123 || c == 125 || c == 91 || c == 93){
    vh = 0; vlen = 0;
    if (c == 123 || c == 91){ if (sp < 63) stk[sp++] = (i32)ph; ph = kh; }
    else if (c == 125 || c == 93){ ph = sp > 0 ? (u32)stk[--sp] : 0; }
  }
  else { vh = imul(vh ^ (u32)c, 0x01000193u); vlen = vlen < 255 ? vlen + 1 : 255; }
  if (mlen > 0 && buf[mptr] == c){ mlen++; mptr++; } else mlen = 0;
  if (pos >= MINLEN){
    u32 h = 0; for (int i = 1; i <= MINLEN; i++) h = imul(h ^ buf[pos - i], 0x01000193u);
    h = h >> (32 - MTB);
    if (mlen == 0){
      i32 cand = mtab[h];
      if (cand > 0){ i32 l = 0; while (l < 32 && cand - 1 - l >= 0 && buf[cand - 1 - l] == buf[pos - 1 - l]) l++; if (l >= MINLEN){ mlen = l; mptr = cand; } }
    }
    mtab[h] = pos;
  }
  if (mode && !inStr && c >= 1 && c <= 6) flatLeft = c;                      /* GR4: a marker byte says how many noise bytes follow */
  byteContexts();
}

static void update(i32 y){
  if (isFlat){ c0 = (c0 << 1) | y; bit++; if (bit == 8){ flatLeft--; c0 = 1; bit = 0; } return; }   /* flat bytes are not kept in the history either */
  i32 t = y ? 65535 : 0;
  for (int i = 0; i < NCTX; i++){
    i32 j = idx[i]; u32 v = tp[j]; i32 c = (i32)(v & 65535), pv = (i32)(v >> 16);
    tp[j] = ((u32)(pv + (((t - pv) * RATE[c]) >> 15)) << 16) | (u32)(c < LIMIT_N ? c + 1 : c);
  }
  if (mi >= 0) mmp[mi] = (u16)(mmp[mi] + ((((y == mexp) ? 65535 : 0) - (i32)mmp[mi]) >> 6));
  i32 e1 = ((y << 12) - pm) * lr, e2 = ((y << 12) - pm2) * lr;
  for (int i = 0; i < NIN; i++){
    i32 xi = x[i];
    mixW[ws + i] += (xi * e1 + 0x8000) >> 16;
    mixW2[ws2 + i] += (xi * e2 + 0x8000) >> 16;
  }
  i32 k = w1 >> 6;
  apm1[a1 + k] = (u16)(apm1[a1 + k] + ((t - (i32)apm1[a1 + k]) >> APMR));
  apm2[a2 + k] = (u16)(apm2[a2 + k] + ((t - (i32)apm2[a2 + k]) >> APMR));
  c0 = (c0 << 1) | y; bit++;
  if (bit == 8) endByte(c0 & 255);
}

static void prime(i32 n){
  lr = mode ? LR4P : LR3;
  for (int k = 0; k < n; k++){
    i32 c = primer[k];
    if (mode){ for (int i = 7; i >= 0; i--){ predict(); update((c >> i) & 1); } continue; }   /* GR4: the primer trains everything, the mixer and refiners too */
    for (int i = 7; i >= 0; i--){
      ctxIndex();
      i32 y = (c >> i) & 1, t = y ? 65535 : 0;
      for (int q = 0; q < NCTX; q++){
        i32 j = idx[q]; u32 v = tp[j]; i32 cn = (i32)(v & 65535), pv = (i32)(v >> 16);
        tp[j] = ((u32)(pv + (((t - pv) * RATE[cn]) >> 15)) << 16) | (u32)(cn < LIMIT_N ? cn + 1 : cn);
      }
      c0 = (c0 << 1) | y; bit++;
      if (bit == 8) endByte(c0 & 255);
    }
  }
}

u8 *in_ptr(void){ return inbuf; }
u8 *out_ptr(void){ return outbuf; }
u8 *primer_ptr(void){ return primer; }
i32 in_max(void){ return BUFMAX - (1 << 16); }

/* inbuf[0..n) -> outbuf, returns the body length (-1 if it does not fit) */
i32 encode(i32 plen, i32 n, i32 md){
  mode = md;
  if (plen < 0 || plen > (1 << 16) || n < 0 || n > (1 << 20) || plen + n > BUFMAX) return -1;
  reset(); prime(plen); lr = mode ? LR4D : LR3;
  i32 o = 0; u32 x1 = 0, x2 = 0xFFFFFFFFu;
  for (i32 k = 0; k < n; k++){
    i32 c = inbuf[k];
    for (int i = 7; i >= 0; i--){
      i32 y = (c >> i) & 1; u32 p = (u32)predict() << 4, range = x2 - x1;
      u32 xmid = x1 + (range >> 16) * p + (((range & 65535) * p) >> 16);
      if (y) x2 = xmid; else x1 = xmid + 1;
      update(y);
      while (((x1 ^ x2) & 0xFF000000u) == 0){ if (o >= (1 << 21) - 8) return -1; outbuf[o++] = (u8)(x2 >> 24); x1 <<= 8; x2 = (x2 << 8) | 255; }
    }
  }
  for (int nb = 1; nb <= 4; nb++){
    int s = 32 - 8 * nb; u64 unit = 1ull << s, v = (((u64)x1 + unit - 1) / unit) * unit;
    if (v <= x2){ for (int j = 0; j < nb; j++) outbuf[o++] = (u8)((v >> (24 - 8 * j)) & 255); break; }
  }
  while (o > 0 && outbuf[o - 1] == 0) o--;
  return o;
}

/* inbuf[0..dlen) is the body; writes n bytes to outbuf */
i32 decode(i32 plen, i32 dlen, i32 n, i32 md){
  mode = md;
  if (plen < 0 || plen > (1 << 16) || n < 0 || n > (1 << 20) || plen + n > BUFMAX || dlen < 0 || dlen > BUFMAX) return -1;
  reset(); prime(plen); lr = mode ? LR4D : LR3;
  u32 x1 = 0, x2 = 0xFFFFFFFFu, xv = 0; i32 ip = 0;
  for (int j = 0; j < 4; j++) xv = (xv << 8) | (ip < dlen ? inbuf[ip++] : 0);
  for (i32 k = 0; k < n; k++){
    i32 c = 0;
    for (int i = 7; i >= 0; i--){
      u32 p = (u32)predict() << 4, range = x2 - x1;
      u32 xmid = x1 + (range >> 16) * p + (((range & 65535) * p) >> 16);
      i32 y = xv <= xmid ? 1 : 0;
      if (y) x2 = xmid; else x1 = xmid + 1;
      update(y); c = (c << 1) | y;
      while (((x1 ^ x2) & 0xFF000000u) == 0){ x1 <<= 8; x2 = (x2 << 8) | 255; xv = (xv << 8) | (ip < dlen ? inbuf[ip++] : 0); }
    }
    outbuf[k] = (u8)c;
  }
  return n;
}
