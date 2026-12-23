// ===================== Мелочи =====================
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const nkey = (i, j) => i + ',' + j;
const unkey = (k) => k.split(',').map(Number);
function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a; }
const plain = (x) => JSON.parse(JSON.stringify(x));
// «1 звезда, 2 звезды, 5 звёзд»
const plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many; };
