import {
  parseDependencies,
  create,
  type MathNode,
  type OperatorNode,
  type ParenthesisNode,
  type ConstantNode,
  type SymbolNode,
} from 'mathjs';
import Fraction from 'fraction.js';

// Parse only. User input is never passed to evaluate(), compile(), or JavaScript eval.
const math = create({ parseDependencies }, { number: 'BigNumber', precision: 64 });
export type Polynomial = Fraction[]; // Coefficients in ascending powers of x.
export type Rule = 'polynomial' | 'product' | 'quotient';
export type Step = { title: string; explanation?: string; latex: string };
export type DomainRoot = { value: number; latex: string };
export type DerivativeResult = {
  rule: Rule;
  inputLatex: string;
  resultLatex: string;
  domainLatex: string;
  roots: DomainRoot[];
  steps: Step[];
  evaluate: (x: number) => number | null;
  evaluateDerivative: (x: number) => number | null;
};
export type PiecewiseResult = {
  a: Fraction;
  left: Polynomial;
  right: Polynomial;
  inputLatex: string;
  valueLatex: string;
  leftLimitLatex: string;
  rightLimitLatex: string;
  leftDerivativeLatex: string;
  rightDerivativeLatex: string;
  continuous: boolean;
  differentiable: boolean;
  reason: string;
  steps: Step[];
};

const ZERO = () => new Fraction(0);
const MAX_DEGREE = 32;
const MAX_LENGTH = 500;

export class InputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InputError';
  }
}

export function fractionLatex(value: Fraction): string {
  const sign = value.s < 0n ? '-' : '';
  return value.d === 1n ? `${sign}${value.n}` : `${sign}\\frac{${value.n}}{${value.d}}`;
}

function trim(p: Polynomial): Polynomial {
  const result = p.slice();
  while (result.length > 1 && result.at(-1)!.equals(0)) result.pop();
  return result.length ? result : [ZERO()];
}
const degree = (p: Polynomial) => trim(p).length - 1;
const isZero = (p: Polynomial) => p.every((c) => c.equals(0));

export function polynomialLatex(p: Polynomial): string {
  const terms: string[] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const c = p[i];
    if (c.equals(0)) continue;
    const magnitude = c.abs();
    const coefficient = i > 0 && magnitude.equals(1) ? '' : fractionLatex(magnitude);
    const variable = i === 0 ? '' : i === 1 ? 'x' : `x^{${i}}`;
    const sign = c.s < 0n ? '-' : terms.length ? '+' : '';
    terms.push(`${sign}${coefficient}${variable}`);
  }
  return terms.join('') || '0';
}

function add(p: Polynomial, q: Polynomial): Polynomial {
  return trim(
    Array.from({ length: Math.max(p.length, q.length) }, (_, i) =>
      (p[i] ?? ZERO()).add(q[i] ?? ZERO()),
    ),
  );
}
function scale(p: Polynomial, c: Fraction): Polynomial {
  return trim(p.map((v) => v.mul(c)));
}
function subtract(p: Polynomial, q: Polynomial): Polynomial {
  return add(p, scale(q, new Fraction(-1)));
}
function multiply(p: Polynomial, q: Polynomial): Polynomial {
  const result = Array.from({ length: p.length + q.length - 1 }, ZERO);
  for (let i = 0; i < p.length; i++)
    for (let j = 0; j < q.length; j++) result[i + j] = result[i + j].add(p[i].mul(q[j]));
  return trim(result);
}
export function derivative(p: Polynomial): Polynomial {
  return trim(p.slice(1).map((c, i) => c.mul(i + 1)));
}
function evaluateExact(p: Polynomial, x: Fraction): Fraction {
  return p.reduceRight((value, c) => value.mul(x).add(c), ZERO());
}
export function evaluatePolynomial(p: Polynomial, x: number): number | null {
  const value = p.reduceRight((result, c) => result * x + c.valueOf(), 0);
  return Number.isFinite(value) ? value : null;
}

function unwrap(node: MathNode): MathNode {
  while (node.type === 'ParenthesisNode') node = (node as ParenthesisNode).content;
  return node;
}

function parseInput(raw: string): MathNode {
  const input = raw
    .trim()
    .replace(/−/g, '-')
    .replace(/×|·/g, '*')
    .replace(/÷/g, '/')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3');
  if (!input) throw new InputError('Masukkan fungsi terlebih dahulu.');
  if (input.length > MAX_LENGTH)
    throw new InputError(`Ekspresi terlalu panjang. Gunakan maksimal ${MAX_LENGTH} karakter.`);
  if (/\d\s*[eE]\s*[+-]?\d/.test(input))
    throw new InputError(
      'Tulis angka sebagai bilangan biasa atau desimal, tanpa notasi eksponen e.',
    );
  let node: MathNode;
  try {
    node = math.parse(input);
  } catch {
    throw new InputError(
      'Ekspresi belum tepat. Periksa tanda kurung dan operatornya, misalnya (x+1)/(x-2).',
    );
  }
  function validate(n: MathNode) {
    switch (n.type) {
      case 'ConstantNode': {
        const value = (n as ConstantNode).value;
        if (value === null || typeof value === 'string' || typeof value === 'boolean')
          throw new InputError('Gunakan angka dan variabel x, bukan teks atau nilai logika.');
        break;
      }
      case 'SymbolNode':
        if ((n as SymbolNode).name !== 'x')
          throw new InputError(
            'Hanya variabel x yang didukung. Fungsi seperti sin, akar, dan log belum didukung.',
          );
        break;
      case 'ParenthesisNode':
        break;
      case 'OperatorNode': {
        const op = n as OperatorNode;
        if (!['+', '-', '*', '/', '^'].includes(op.op))
          throw new InputError('Operator yang didukung: +, -, *, /, dan ^.');
        break;
      }
      default:
        throw new InputError(
          'Bentuk ini tidak didukung. Gunakan polinomial, hasil kali, atau hasil bagi dua polinomial.',
        );
    }
    n.forEach((child) => validate(child));
  }
  validate(node);
  return node;
}

export function previewExpression(raw: string): string | null {
  try {
    return parseInput(raw).toTex({ parenthesis: 'auto', implicit: 'hide' });
  } catch {
    return null;
  }
}

function toPolynomial(rawNode: MathNode, maxDegree = MAX_DEGREE): Polynomial {
  const node = unwrap(rawNode);
  let result: Polynomial;
  if (node.type === 'ConstantNode') {
    const v = (node as ConstantNode).value;
    try {
      const text =
        typeof v === 'object' && v !== null && 'toFixed' in v
          ? (v as { toFixed: () => string }).toFixed()
          : String(v);
      result = [new Fraction(text)];
    } catch {
      throw new InputError(
        'Angka tidak valid. Gunakan bilangan bulat, desimal bertitik, atau pecahan.',
      );
    }
  } else if (node.type === 'SymbolNode') result = [ZERO(), new Fraction(1)];
  else if (node.type === 'OperatorNode') {
    const { op, args } = node as OperatorNode;
    const p = toPolynomial(args[0], maxDegree);
    if (args.length === 1) return op === '-' ? scale(p, new Fraction(-1)) : p;
    const q = toPolynomial(args[1], maxDegree);
    switch (op) {
      case '+':
        result = add(p, q);
        break;
      case '-':
        result = subtract(p, q);
        break;
      case '*':
        if (!isZero(p) && !isZero(q) && degree(p) + degree(q) > maxDegree)
          throw new InputError(`Derajat polinomial maksimal ${maxDegree} untuk masukan ini.`);
        result = multiply(p, q);
        break;
      case '/':
        if (isZero(q))
          throw new InputError('Penyebut tidak boleh nol, termasuk ekspresi yang identik nol.');
        if (degree(q) !== 0)
          throw new InputError(
            'Bagian ini harus berupa polinomial. Untuk pembagian dengan variabel, pilih bentuk Hasil bagi.',
          );
        result = scale(p, new Fraction(1).div(q[0]));
        break;
      case '^': {
        if (degree(q) !== 0 || q[0].d !== 1n || q[0].s < 0n || q[0].compare(MAX_DEGREE) > 0)
          throw new InputError(`Pangkat harus bilangan bulat dari 0 sampai ${MAX_DEGREE}.`);
        const power = q[0].valueOf();
        if (!isZero(p) && degree(p) * power > maxDegree)
          throw new InputError(`Derajat polinomial maksimal ${maxDegree} untuk masukan ini.`);
        result = [new Fraction(1)];
        for (let i = 0; i < power; i++) result = multiply(result, p);
        break;
      }
      default:
        throw new InputError('Operator tidak didukung.');
    }
  } else throw new InputError('Gunakan bentuk polinomial yang valid.');
  if (degree(result) > maxDegree)
    throw new InputError(`Derajat polinomial maksimal ${maxDegree} untuk masukan ini.`);
  return trim(result);
}

function divideWithRemainder(p: Polynomial, q: Polynomial): [Polynomial, Polynomial] {
  let remainder = trim(p);
  const quotient = Array.from({ length: Math.max(1, degree(p) - degree(q) + 1) }, ZERO);
  while (!isZero(remainder) && degree(remainder) >= degree(q)) {
    const shift = degree(remainder) - degree(q);
    const c = remainder.at(-1)!.div(q.at(-1)!);
    quotient[shift] = quotient[shift].add(c);
    remainder = subtract(remainder, [...Array.from({ length: shift }, ZERO), ...scale(q, c)]);
  }
  return [trim(quotient), remainder];
}
function gcd(p: Polynomial, q: Polynomial): Polynomial {
  while (!isZero(q)) {
    const remainder = divideWithRemainder(p, q)[1];
    p = q;
    q = remainder;
  }
  return scale(p, new Fraction(1).div(p.at(-1)!));
}

function integerSqrt(n: bigint): bigint {
  if (n < 2n) return n;
  let x = 1n << BigInt(Math.ceil(n.toString(2).length / 2));
  let next = (x + n / x) >> 1n;
  while (next < x) {
    x = next;
    next = (x + n / x) >> 1n;
  }
  return x;
}

function realRoots(p: Polynomial): DomainRoot[] {
  if (degree(p) === 0) return [];
  if (degree(p) === 1) {
    const r = p[0].neg().div(p[1]);
    return [{ value: r.valueOf(), latex: fractionLatex(r) }];
  }
  const [c, b, a] = p;
  const d = b.mul(b).sub(a.mul(c).mul(4));
  if (d.compare(0) < 0) return [];
  if (d.equals(0)) {
    const r = b.neg().div(a.mul(2));
    return [{ value: r.valueOf(), latex: fractionLatex(r) }];
  }
  const sn = integerSqrt(d.n),
    sd = integerSqrt(d.d);
  if (sn * sn === d.n && sd * sd === d.d) {
    const root = new Fraction(sn, sd);
    return [b.neg().sub(root).div(a.mul(2)), b.neg().add(root).div(a.mul(2))]
      .map((r) => ({ value: r.valueOf(), latex: fractionLatex(r) }))
      .sort((u, v) => u.value - v.value);
  }
  // Stable numeric quadratic formula, while the displayed roots remain exact radicals.
  const q = b.add(new Fraction(b.s).mul(new Fraction(Math.sqrt(d.valueOf())))).mul(-0.5);
  const values = [q.div(a).valueOf(), c.div(q).valueOf()].sort((u, v) => u - v);
  const candidates = [-1, 1]
    .map((sign) => ({
      value: (-b.valueOf() + sign * Math.sqrt(d.valueOf())) / (2 * a.valueOf()),
      latex: `\\frac{${fractionLatex(b.neg())}${sign < 0 ? '-' : '+'}\\sqrt{${fractionLatex(d)}}}{${fractionLatex(a.mul(2))}}`,
    }))
    .sort((u, v) => u.value - v.value);
  return candidates.map((root, i) => ({ ...root, value: values[i] }));
}

const parenthesize = (latex: string) => `\\left(${latex}\\right)`;
const finite = (x: number) => (Number.isFinite(x) ? x : null);

export function calculateDerivative(input: string, rule: Rule): DerivativeResult {
  const node = parseInput(input);
  const top = unwrap(node);
  const steps: Step[] = [];
  const domainDefault = 'x\\in\\mathbb{R}';
  if (rule === 'polynomial') {
    const p = toPolynomial(node),
      dp = derivative(p);
    steps.push({
      title: 'Gunakan aturan pangkat',
      explanation: 'Turunkan setiap suku. Turunan konstanta adalah nol.',
      latex: '\\frac{d}{dx}(cx^n)=cnx^{n-1}',
    });
    const terms: string[] = [];
    for (let i = p.length - 1; i >= 1; i--)
      if (!p[i].equals(0))
        terms.push(`${parenthesize(fractionLatex(p[i]))}\\cdot ${i}x^{${i - 1}}`);
    steps.push({
      title: 'Turunkan suku demi suku',
      latex: `f'(x)=${terms.length ? terms.join('+') + (p[0].equals(0) ? '' : '+0') : '0'}`,
    });
    steps.push({ title: 'Sederhanakan hasil', latex: `f'(x)=${polynomialLatex(dp)}` });
    return {
      rule,
      inputLatex: polynomialLatex(p),
      resultLatex: polynomialLatex(dp),
      domainLatex: domainDefault,
      roots: [],
      steps,
      evaluate: (x) => evaluatePolynomial(p, x),
      evaluateDerivative: (x) => evaluatePolynomial(dp, x),
    };
  }
  const operator = rule === 'product' ? '*' : '/';
  if (
    top.type !== 'OperatorNode' ||
    (top as OperatorNode).op !== operator ||
    (top as OperatorNode).args.length !== 2
  )
    throw new InputError(
      rule === 'product'
        ? 'Tulis hasil kali dua polinomial, misalnya (2x+1)(x-3).'
        : 'Tulis hasil bagi dua polinomial, misalnya (x+1)/(x-2).',
    );
  const [uNode, vNode] = (top as OperatorNode).args;
  const max = rule === 'quotient' ? 2 : MAX_DEGREE;
  const u = toPolynomial(uNode, max),
    v = toPolynomial(vNode, max);
  if (rule === 'quotient' && isZero(v))
    throw new InputError('Penyebut identik nol. Fungsi tidak terdefinisi untuk seluruh x.');
  const du = derivative(u),
    dv = derivative(v);
  const U = polynomialLatex(u),
    V = polynomialLatex(v),
    DU = polynomialLatex(du),
    DV = polynomialLatex(dv);
  steps.push({ title: 'Tentukan dua bagian fungsi', latex: `u=${U},\\qquad v=${V}` });
  steps.push({ title: 'Turunkan masing-masing bagian', latex: `u'=${DU},\\qquad v'=${DV}` });
  if (rule === 'product') {
    const p = multiply(u, v),
      dp = add(multiply(du, v), multiply(u, dv));
    steps.push({ title: 'Terapkan aturan hasil kali', latex: `(uv)'=u'v+uv'` });
    steps.push({
      title: 'Substitusikan turunan',
      latex: `f'(x)=${parenthesize(DU)}${parenthesize(V)}+${parenthesize(U)}${parenthesize(DV)}`,
    });
    steps.push({ title: 'Sederhanakan hasil', latex: `f'(x)=${polynomialLatex(dp)}` });
    return {
      rule,
      inputLatex: `${parenthesize(U)}${parenthesize(V)}`,
      resultLatex: polynomialLatex(dp),
      domainLatex: domainDefault,
      roots: [],
      steps,
      evaluate: (x) => evaluatePolynomial(p, x),
      evaluateDerivative: (x) => evaluatePolynomial(dp, x),
    };
  }
  const numerator = subtract(multiply(du, v), multiply(u, dv));
  const denominator = multiply(v, v);
  const roots = realRoots(v);
  const domainLatex = roots.length
    ? `x\\in\\mathbb{R},\\quad x\\notin\\left\\{${roots.map((r) => r.latex).join(',\\;')}\\right\\}`
    : domainDefault;
  let resultLatex: string;
  let simpleNumerator = numerator,
    simpleDenominator = denominator;
  if (isZero(numerator)) resultLatex = '0';
  else {
    const common = gcd(numerator, denominator);
    simpleNumerator = divideWithRemainder(numerator, common)[0];
    simpleDenominator = divideWithRemainder(denominator, common)[0];
    if (degree(simpleDenominator) === 0)
      resultLatex = polynomialLatex(
        scale(simpleNumerator, new Fraction(1).div(simpleDenominator[0])),
      );
    else if (degree(common) > 0)
      resultLatex = `\\frac{${polynomialLatex(simpleNumerator)}}{${polynomialLatex(simpleDenominator)}}`;
    else resultLatex = `\\frac{${polynomialLatex(numerator)}}{${parenthesize(V)}^2}`;
  }
  steps.push({
    title: 'Terapkan aturan hasil bagi',
    latex: `\\left(\\frac{u}{v}\\right)'=\\frac{u'v-uv'}{v^2},\\qquad v\\ne0`,
  });
  steps.push({
    title: 'Substitusikan turunan',
    latex: `f'(x)=\\frac{${parenthesize(DU)}${parenthesize(V)}-${parenthesize(U)}${parenthesize(DV)}}{${parenthesize(V)}^2}`,
  });
  steps.push({
    title: 'Sederhanakan dan periksa domain',
    explanation: roots.length
      ? 'Fungsi dan turunannya tidak terdefinisi pada akar penyebut asli, termasuk setelah pencoretan faktor.'
      : 'Penyebut tidak mempunyai akar real, sehingga tidak ada x real yang dikecualikan.',
    latex: `f'(x)=${resultLatex},\\qquad ${domainLatex}`,
  });
  const excluded = (x: number) =>
    roots.some((r) => Math.abs(x - r.value) <= 1e-12 * Math.max(1, Math.abs(r.value)));
  const ratio = (p: Polynomial, q: Polynomial, x: number) => {
    if (excluded(x)) return null;
    const n = evaluatePolynomial(p, x),
      d = evaluatePolynomial(q, x);
    return n === null || d === null || d === 0 ? null : finite(n / d);
  };
  return {
    rule,
    inputLatex: `\\frac{${U}}{${V}}`,
    resultLatex,
    domainLatex,
    roots,
    steps,
    evaluate: (x) => ratio(u, v, x),
    evaluateDerivative: (x) =>
      isZero(numerator) && !excluded(x) ? 0 : ratio(simpleNumerator, simpleDenominator, x),
  };
}

export function calculatePiecewise(
  leftInput: string,
  rightInput: string,
  pointInput: string,
): PiecewiseResult {
  const left = toPolynomial(parseInput(leftInput), 2);
  const right = toPolynomial(parseInput(rightInput), 2);
  const point = toPolynomial(parseInput(pointInput), 0);
  const a = point[0];
  if (!Number.isFinite(a.valueOf()))
    throw new InputError('Titik sambung terlalu besar untuk ditampilkan pada grafik.');
  const leftValue = evaluateExact(left, a),
    rightValue = evaluateExact(right, a);
  const dl = evaluateExact(derivative(left), a),
    dr = evaluateExact(derivative(right), a);
  const continuous = leftValue.equals(rightValue);
  const differentiable = continuous && dl.equals(dr);
  const A = fractionLatex(a),
    L = polynomialLatex(left),
    R = polynomialLatex(right);
  const leftDerivativeLatex = continuous
    ? fractionLatex(dl)
    : leftValue.compare(rightValue) > 0
      ? '-\\infty'
      : '+\\infty';
  const reason = !continuous
    ? 'Limit kiri dan kanan berbeda, sehingga fungsi tidak kontinu. Turunan kiri tidak ada sebagai nilai hingga; fungsi tidak diferensiabel.'
    : !differentiable
      ? 'Fungsi kontinu, tetapi turunan kiri dan kanan berbeda. Terdapat sudut di titik sambung, sehingga fungsi tidak diferensiabel.'
      : 'Fungsi kontinu dan kedua turunan satu sisi ada, bernilai hingga, serta sama. Fungsi diferensiabel di titik sambung.';
  const steps: Step[] = [
    {
      title: 'Tentukan nilai fungsi di titik sambung',
      explanation: 'Tanda ≥ berada pada cabang kanan, jadi gunakan R(a).',
      latex: `f(${A})=R(${A})=${fractionLatex(rightValue)}`,
    },
    {
      title: 'Bandingkan limit kiri dan kanan',
      latex: `\\lim_{x\\to ${A}^-}f(x)=${fractionLatex(leftValue)},\\qquad \\lim_{x\\to ${A}^+}f(x)=${fractionLatex(rightValue)}`,
    },
    {
      title: continuous ? 'Syarat kontinuitas terpenuhi' : 'Syarat kontinuitas tidak terpenuhi',
      latex: continuous
        ? `\\lim_{x\\to ${A}^-}f(x)=\\lim_{x\\to ${A}^+}f(x)=f(${A})=${fractionLatex(rightValue)}`
        : `${fractionLatex(leftValue)}\\ne ${fractionLatex(rightValue)}`,
    },
    {
      title: 'Periksa turunan satu sisi',
      explanation: continuous
        ? 'Karena kontinu, turunan satu sisi sama dengan turunan cabang masing-masing di a.'
        : 'Gunakan definisi turunan dengan f(a), bukan sekadar turunan rumus cabang kiri.',
      latex: continuous
        ? `f'_-(${A})=L'(${A})=${fractionLatex(dl)},\\qquad f'_+(${A})=R'(${A})=${fractionLatex(dr)}`
        : `f'_-(${A})=\\lim_{h\\to0^-}\\frac{L(${A}+h)-R(${A})}{h}=${leftDerivativeLatex},\\qquad f'_+(${A})=${fractionLatex(dr)}`,
    },
  ];
  return {
    a,
    left,
    right,
    inputLatex: `f(x)=\\begin{cases}${L},&x<${A}\\\\${R},&x\\ge ${A}\\end{cases}`,
    valueLatex: fractionLatex(rightValue),
    leftLimitLatex: fractionLatex(leftValue),
    rightLimitLatex: fractionLatex(rightValue),
    leftDerivativeLatex,
    rightDerivativeLatex: fractionLatex(dr),
    continuous,
    differentiable,
    reason,
    steps,
  };
}
