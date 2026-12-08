import { describe, expect, it } from 'vitest';
import { calculateDerivative, calculatePiecewise, InputError, previewExpression } from './engine';

describe('contoh turunan wajib', () => {
  it('menurunkan polinomial dengan langkah pangkat', () => {
    const r = calculateDerivative('4x^2+3x-2', 'polynomial');
    expect(r.resultLatex).toBe('8x+3');
    expect(r.evaluateDerivative(2)).toBe(19);
    expect(r.steps[0].title).toContain('pangkat');
  });
  it('mempertahankan aturan hasil kali sebelum penyederhanaan', () => {
    const r = calculateDerivative('(2x+1)(x-3)', 'product');
    expect(r.resultLatex).toBe('4x-5');
    expect(r.steps.some((s) => s.latex.includes("u'v+uv'"))).toBe(true);
    expect(r.evaluateDerivative(2)).toBe(3);
  });
  it('menghitung hasil bagi dan mengeluarkan x=2 dari domain', () => {
    const r = calculateDerivative('(x+1)/(x-2)', 'quotient');
    expect(r.resultLatex).toBe('\\frac{-3}{\\left(x-2\\right)^2}');
    expect(r.roots).toEqual([{ value: 2, latex: '2' }]);
    expect(r.evaluate(2)).toBeNull();
    expect(r.evaluateDerivative(2)).toBeNull();
    expect(r.evaluateDerivative(0)).toBe(-0.75);
  });
});

describe('polinomial dan aritmetika eksak', () => {
  it.each([
    ['7', '0'],
    ['0', '0'],
    ['x', '1'],
    ['-x^2-3x', '-2x-3'],
    ['x³', '3x^{2}'],
    ['(1/2)*x^2', 'x'],
    ['0.1x+0.2x', '\\frac{3}{10}'],
    ['0.1234567890123456789x', '\\frac{1234567890123456789}{10000000000000000000}'],
  ])('%s → %s', (input, expected) => {
    expect(calculateDerivative(input, 'polynomial').resultLatex).toBe(expected);
  });
  it('mendukung faktor kuadrat dan hasil berderajat empat', () => {
    const r = calculateDerivative('(x^2+1)*(x^2-1)', 'product');
    expect(r.resultLatex).toBe('4x^{3}');
    expect(r.evaluate(2)).toBe(15);
  });
  it('menerima polinomial kubik di luar bentuk hasil bagi', () => {
    expect(calculateDerivative('x^3+2x', 'polynomial').resultLatex).toBe('3x^{2}+2');
  });
});

describe('domain hasil bagi', () => {
  it('mempertahankan lubang domain setelah faktor dicoret', () => {
    const r = calculateDerivative('(x^2-1)/(x-1)', 'quotient');
    expect(r.resultLatex).toBe('1');
    expect(r.roots.map((v) => v.value)).toEqual([1]);
    expect(r.evaluateDerivative(1)).toBeNull();
    expect(r.evaluateDerivative(3)).toBe(1);
  });
  it('mempertahankan domain pada turunan nol', () => {
    const r = calculateDerivative('x/x', 'quotient');
    expect(r.resultLatex).toBe('0');
    expect(r.evaluateDerivative(0)).toBeNull();
    expect(r.evaluateDerivative(2)).toBe(0);
  });
  it('mengenali dua akar penyebut', () => {
    expect(calculateDerivative('1/(x^2-1)', 'quotient').roots.map((r) => r.value)).toEqual([-1, 1]);
  });
  it('mengenali akar kembar satu kali', () => {
    expect(calculateDerivative('1/(x^2-2x+1)', 'quotient').roots).toEqual([
      { value: 1, latex: '1' },
    ]);
  });
  it('mengenali penyebut tanpa akar real', () => {
    expect(calculateDerivative('1/(x^2+1)', 'quotient').roots).toEqual([]);
  });
  it('menampilkan akar irasional dengan radikal eksak', () => {
    const r = calculateDerivative('1/(x^2-2)', 'quotient');
    expect(r.roots[0].value).toBeCloseTo(-Math.sqrt(2));
    expect(r.roots[1].value).toBeCloseTo(Math.sqrt(2));
    expect(r.domainLatex).toContain('\\sqrt{8}');
  });
  it('mendukung penyebut konstan', () => {
    expect(calculateDerivative('(x^2+1)/2', 'quotient').resultLatex).toBe('x');
  });
});

describe('diferensiabilitas', () => {
  it('contoh wajib kontinu dan diferensiabel di a=1', () => {
    const r = calculatePiecewise('x^2', '2x-1', '1');
    expect(r.continuous).toBe(true);
    expect(r.differentiable).toBe(true);
    expect(r.valueLatex).toBe('1');
    expect(r.leftDerivativeLatex).toBe('2');
    expect(r.rightDerivativeLatex).toBe('2');
  });
  it('contoh wajib kontinu tetapi mempunyai sudut', () => {
    const r = calculatePiecewise('x^2', '3x-2', '1');
    expect(r.continuous).toBe(true);
    expect(r.differentiable).toBe(false);
    expect(r.leftDerivativeLatex).toBe('2');
    expect(r.rightDerivativeLatex).toBe('3');
  });
  it('menolak diferensiabilitas saat kedua kemiringan sama tetapi terjadi loncatan', () => {
    const r = calculatePiecewise('x^2', 'x^2+1', '1');
    expect(r.continuous).toBe(false);
    expect(r.differentiable).toBe(false);
    expect(r.valueLatex).toBe('2');
    expect(r.leftLimitLatex).toBe('1');
    expect(r.leftDerivativeLatex).toBe('+\\infty');
    expect(r.rightDerivativeLatex).toBe('2');
  });
  it('memberi tanda divergensi kiri yang benar pada loncatan turun', () => {
    expect(calculatePiecewise('2', '1', '0').leftDerivativeLatex).toBe('-\\infty');
  });
  it('membandingkan nilai pecahan secara eksak', () => {
    const r = calculatePiecewise('x^2', 'x-1/4', '1/2');
    expect(r.valueLatex).toBe('\\frac{1}{4}');
    expect(r.differentiable).toBe(true);
  });
  it('membedakan selisih desimal kecil tanpa toleransi float', () => {
    expect(calculatePiecewise('0.1+0.2', '0.3', '0').differentiable).toBe(true);
    expect(calculatePiecewise('1', '1.00000000000000000001', '0').continuous).toBe(false);
  });
  it('mendukung titik negatif dan cabang konstan', () => {
    expect(calculatePiecewise('3', '3', '-2').differentiable).toBe(true);
  });
  it('menolak cabang kubik dan titik sambung berupa variabel', () => {
    expect(() => calculatePiecewise('x^3', 'x', '1')).toThrow(InputError);
    expect(() => calculatePiecewise('x', 'x', 'x')).toThrow(InputError);
  });
});

describe('validasi dan keamanan parser', () => {
  it.each([
    '',
    'sin(x)',
    'y+2',
    'x=3',
    'x;2',
    'x[1]',
    '[1,2]',
    'import("abc")',
    'x!',
    'x<2',
    'sqrt(x)',
    'x^(-1)',
    'x^(1/2)',
    'x^x',
    'x^99999999',
    'true',
    '"teks"',
    'Infinity',
    '(x+1',
    '1e999999',
  ])('menolak %s', (input) => {
    expect(() => calculateDerivative(input, 'polynomial')).toThrow(InputError);
  });
  it.each(['1/0', '(x+1)/(x-x)', '1/(0*x)'])('menolak penyebut identik nol: %s', (input) => {
    expect(() => calculateDerivative(input, 'quotient')).toThrow(/nol/);
  });
  it('menolak pembilang atau penyebut kubik pada mode hasil bagi', () => {
    expect(() => calculateDerivative('x^3/(x+1)', 'quotient')).toThrow(/maksimal 2/);
  });
  it('memberikan pesan ketika bentuk fungsi tidak sesuai pilihan', () => {
    expect(() => calculateDerivative('x+1', 'product')).toThrow(/hasil kali/);
    expect(() => calculateDerivative('1/(x-1)', 'polynomial')).toThrow(/Hasil bagi/);
  });
  it('menolak ekspresi terlalu panjang', () => {
    expect(() => calculateDerivative('x+'.repeat(251) + '1', 'polynomial')).toThrow(/panjang/);
  });
  it('pratinjau tidak mengeksekusi ekspresi yang tidak didukung', () => {
    expect(previewExpression('import("x")')).toBeNull();
    expect(previewExpression('x^2')).toContain('x');
  });
});
