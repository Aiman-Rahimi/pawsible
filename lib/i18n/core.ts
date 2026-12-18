/** Uses key_one when n is 1 and that key exists. */
export function plural(t: (k: string, v?: Record<string, string | number>) => string, key: string, n: number, vars: Record<string, string | number> = {}) {
  const one = `${key}_one`;
  const k = n === 1 && t(one) !== one ? one : key;
  return t(k, { n, ...vars });
}

export function fill(text: string, vars?: Record<string, string | number>) {
  return vars ? text.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? "").toString()) : text;
}
