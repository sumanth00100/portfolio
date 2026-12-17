export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));

export function hash2(x, y) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

export function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm(x, y, oct = 5) {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) {
    s += a * vnoise(x * f, y * f);
    f *= 2.03;
    a *= 0.5;
  }
  return s;
}

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Monotone cubic (Fritsch–Butland) sampler over keyframes with numeric / array fields. */
export function makeSampler(keys) {
  const fields = Object.keys(keys[0]).filter((k) => k !== 't');
  const out = {};
  const tangent = (d0, d1, dt) => (d0 * d1 <= 0 ? 0 : ((2 * d0 * d1) / (d0 + d1)) * dt);
  const val = (a, b, c, d, s, t0, t1, tm, tn) => {
    const dt = t1 - t0;
    const dc = (b - a) / dt;
    const dm = tm === t0 ? dc : (a - c) / (t0 - tm);
    const dn = tn === t1 ? dc : (d - b) / (tn - t1);
    const m0 = tangent(dm, dc, dt);
    const m1 = tangent(dc, dn, dt);
    const s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * a + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * b + (s3 - s2) * m1;
  };
  return (t) => {
    t = clamp(t);
    let i = 0;
    while (i < keys.length - 2 && t > keys[i + 1].t) i++;
    const k0 = keys[i], k1 = keys[i + 1];
    const km = keys[i - 1] || k0, kn = keys[i + 2] || k1;
    const s = clamp((t - k0.t) / (k1.t - k0.t));
    for (const f of fields) {
      const a = k0[f];
      if (Array.isArray(a)) {
        out[f] = out[f] || [];
        for (let j = 0; j < a.length; j++)
          out[f][j] = val(a[j], k1[f][j], km[f][j], kn[f][j], s, k0.t, k1.t, km.t, kn.t);
      } else {
        out[f] = val(a, k1[f], km[f], kn[f], s, k0.t, k1.t, km.t, kn.t);
      }
    }
    return out;
  };
}
