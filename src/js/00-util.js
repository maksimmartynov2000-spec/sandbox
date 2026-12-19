// ===================== Мелочи =====================
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const nkey = (i, j) => i + ',' + j;
const unkey = (k) => k.split(',').map(Number);
function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a; }
const plain = (x) => JSON.parse(JSON.stringify(x));
