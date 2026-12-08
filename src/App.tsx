import { lazy, Suspense, useId, useMemo, useRef, useState } from 'react';
import {
  calculateDerivative,
  calculatePiecewise,
  fractionLatex,
  previewExpression,
  type DerivativeResult,
  type PiecewiseResult,
  type Rule,
  type Step,
} from './math/engine';
import { Icon } from './components/Icon';
import { MathFormula } from './components/Math';

const FunctionGraph = lazy(() =>
  import('./components/Graph').then((module) => ({ default: module.FunctionGraph })),
);
const graphFallback = (
  <section className="card graph-loading" role="status">
    Menyiapkan grafik…
  </section>
);

const derivativeExamples: { label: string; rule: Rule; input: string }[] = [
  { label: 'Polinomial', rule: 'polynomial', input: '4x^2+3x-2' },
  { label: 'Hasil kali', rule: 'product', input: '(2x+1)(x-3)' },
  { label: 'Hasil bagi', rule: 'quotient', input: '(x+1)/(x-2)' },
];
const piecewiseExamples = [
  { label: 'Diferensiabel', left: 'x^2', right: '2x-1', a: '1' },
  { label: 'Ada sudut', left: 'x^2', right: '3x-2', a: '1' },
  { label: 'Tidak kontinu', left: 'x^2', right: 'x^2+1', a: '1' },
];
const ruleNames: Record<Rule, string> = {
  polynomial: 'Aturan pangkat',
  product: 'Aturan hasil kali',
  quotient: 'Aturan hasil bagi',
};

function Steps({ steps }: { steps: Step[] }) {
  const id = useId();
  return (
    <section className="steps-section" aria-labelledby={id}>
      <div className="steps-heading">
        <h3 id={id}>Langkah penyelesaian</h3>
        <span>{steps.length} langkah</span>
      </div>
      <ol className="steps-list">
        {steps.map((step, index) => (
          <li key={index}>
            <span className="step-number">{String(index + 1).padStart(2, '0')}</span>
            <div className="step-content">
              <h4>{step.title}</h4>
              {step.explanation && <p>{step.explanation}</p>}
              <MathFormula latex={step.latex} block />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Preview({ input }: { input: string }) {
  const latex = useMemo(() => previewExpression(input), [input]);
  return (
    <div className="input-preview">
      <span>PRATINJAU</span>
      {latex ? (
        <MathFormula latex={`f(x)=${latex}`} />
      ) : (
        <span className="preview-placeholder">Rumus akan muncul di sini</span>
      )}
    </div>
  );
}

function InputGuide({ piecewise = false }: { piecewise?: boolean }) {
  return (
    <details className="input-guide">
      <summary>
        <Icon name="book" />
        Panduan penulisan
        <Icon name="chevron" size={15} />
      </summary>
      <div>
        <p>
          Gunakan <code>x^2</code> untuk pangkat, <code>2x</code> untuk perkalian, dan tanda kurung
          untuk mengelompokkan.
        </p>
        <p>
          Contoh pecahan: <code>(1/2)*x^2</code>. Desimal memakai titik, misalnya <code>0.5x</code>.
        </p>
        <p>
          {piecewise
            ? 'Setiap cabang maksimal kuadrat. Titik a dapat berupa bilangan bulat, desimal, atau pecahan seperti 1/2.'
            : 'Polinomial maksimal derajat 32 per faktor. Untuk hasil bagi, pembilang dan penyebut maksimal kuadrat.'}
        </p>
      </div>
    </details>
  );
}

function ErrorMessage({ message }: { message: string }) {
  return message ? (
    <div className="error-message" role="alert">
      <Icon name="info" />
      <span>{message}</span>
    </div>
  ) : null;
}

function DerivativeCalculator({ active }: { active: boolean }) {
  const [rule, setRule] = useState<Rule>('polynomial');
  const [input, setInput] = useState('4x^2+3x-2');
  const [result, setResult] = useState<DerivativeResult | null>(() =>
    calculateDerivative('4x^2+3x-2', 'polynomial'),
  );
  const [submitted, setSubmitted] = useState({ input, rule });
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const stale = submitted.input !== input || submitted.rule !== rule;
  const calculate = (value = input, mode = rule) => {
    try {
      setResult(calculateDerivative(value, mode));
      setError('');
      setSubmitted({ input: value, rule: mode });
      setRevision((r) => r + 1);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Input tidak dapat dihitung. Periksa kembali fungsi.',
      );
      setResult(null);
    }
  };
  const useExample = (example: (typeof derivativeExamples)[number]) => {
    setInput(example.input);
    setRule(example.rule);
    calculate(example.input, example.rule);
  };
  return (
    <div className="workspace">
      <aside className="input-column">
        <section className="card input-card">
          <div className="card-eyebrow">
            <span className="small-dot" /> MULAI DARI FUNGSI
          </div>
          <h2>
            Apa fungsi yang ingin
            <br className="desktop-br" /> kamu turunkan?
          </h2>
          <p className="card-description">Masukkan fungsi, lalu ikuti prosesnya.</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              calculate();
            }}
          >
            <label className="field-label" htmlFor="function-type">
              Bentuk fungsi
            </label>
            <div className="select-wrapper">
              <select
                id="function-type"
                value={rule}
                onChange={(e) => setRule(e.target.value as Rule)}
              >
                <option value="polynomial">Polinomial</option>
                <option value="product">Hasil kali dua polinomial</option>
                <option value="quotient">Hasil bagi dua polinomial</option>
              </select>
              <Icon name="chevron" size={16} />
            </div>
            <label className="field-label" htmlFor="function-input">
              Fungsi f(x)
            </label>
            <div className="expression-field">
              <span aria-hidden="true">f(x) =</span>
              <input
                id="function-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={500}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                aria-describedby="function-help"
                aria-invalid={!!error}
              />
            </div>
            <p className="field-hint" id="function-help">
              Gunakan x sebagai variabel dan ^ untuk pangkat.
            </p>
            <Preview input={input} />
            <ErrorMessage message={error} />
            <button className="primary-button" type="submit">
              Hitung turunan
              <Icon name="arrow" />
            </button>
          </form>
          <div className="examples">
            <span className="field-label">Atau, coba contoh</span>
            <div className="example-buttons">
              {derivativeExamples.map((example) => (
                <button key={example.rule} type="button" onClick={() => useExample(example)}>
                  {example.label}
                  <span aria-hidden="true">↗</span>
                </button>
              ))}
            </div>
          </div>
          <InputGuide />
          <button
            type="button"
            className="reset-button"
            onClick={() => useExample(derivativeExamples[0])}
          >
            <Icon name="reset" size={15} />
            Kembali ke awal
          </button>
        </section>
        <div className="concept-note">
          <span className="concept-symbol">f′</span>
          <p>
            <strong>Turunan adalah laju perubahan.</strong> Nilainya memberi tahu seberapa cepat
            fungsi berubah di suatu titik.
          </p>
        </div>
      </aside>
      <div className="output-column">
        {result ? (
          <>
            <section className="card result-card" aria-label="Hasil perhitungan turunan">
              <div className="section-heading">
                <span className="card-eyebrow">HASIL PERHITUNGAN</span>
                <span className="rule-badge">{ruleNames[result.rule]}</span>
              </div>
              {stale && (
                <p className="stale-notice" role="status">
                  Input berubah. Klik Hitung turunan untuk memperbarui hasil di bawah.
                </p>
              )}
              <div className="result-equation">
                <span className="result-overline">Turunan pertama</span>
                <MathFormula latex={`f'(x)=${result.resultLatex}`} block />
              </div>
              <div className="domain-strip">
                <Icon name="info" size={16} />
                <div>
                  <strong>Domain fungsi dan turunan</strong>
                  <MathFormula latex={result.domainLatex} />
                  {result.roots.length > 0 && (
                    <p>Fungsi dan turunannya tidak terdefinisi pada nilai x yang dikecualikan.</p>
                  )}
                </div>
              </div>
              <Steps steps={result.steps} />
            </section>
            {active && (
              <Suspense fallback={graphFallback}>
                <FunctionGraph key={revision} derivative={result} />
              </Suspense>
            )}
          </>
        ) : (
          <EmptyResult />
        )}
        <span className="sr-only" role="status">
          {result && !stale
            ? `Perhitungan selesai menggunakan ${ruleNames[result.rule]}. Hasil dan langkah penyelesaian tersedia.`
            : ''}
        </span>
      </div>
    </div>
  );
}

function EmptyResult() {
  return (
    <section className="card empty-result">
      <span className="empty-symbol">f′(x)</span>
      <h2>Mari mulai menghitung</h2>
      <p>
        Periksa masukan di sebelah kiri, lalu tekan tombol hitung untuk melihat hasil dan
        langkahnya.
      </p>
    </section>
  );
}

function PiecewiseCalculator({ active }: { active: boolean }) {
  const [left, setLeft] = useState('x^2');
  const [right, setRight] = useState('2x-1');
  const [a, setA] = useState('1');
  const [result, setResult] = useState<PiecewiseResult | null>(() =>
    calculatePiecewise('x^2', '2x-1', '1'),
  );
  const [submitted, setSubmitted] = useState({ left, right, a });
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const stale = submitted.left !== left || submitted.right !== right || submitted.a !== a;
  const calculate = (l = left, r = right, point = a) => {
    try {
      setResult(calculatePiecewise(l, r, point));
      setError('');
      setSubmitted({ left: l, right: r, a: point });
      setRevision((v) => v + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Input tidak dapat diperiksa.');
      setResult(null);
    }
  };
  const useExample = (example: (typeof piecewiseExamples)[number]) => {
    setLeft(example.left);
    setRight(example.right);
    setA(example.a);
    calculate(example.left, example.right, example.a);
  };
  return (
    <div className="workspace">
      <aside className="input-column">
        <section className="card input-card">
          <div className="card-eyebrow">
            <span className="small-dot" /> PERIKSA TITIK SAMBUNG
          </div>
          <h2>
            Apakah kedua cabang
            <br className="desktop-br" /> tersambung mulus?
          </h2>
          <p className="card-description">Bandingkan nilai, limit, dan turunannya.</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              calculate();
            }}
          >
            <label className="field-label" htmlFor="left-input">
              Cabang kiri <span className="label-detail">x &lt; a</span>
            </label>
            <div className="expression-field">
              <span aria-hidden="true">L(x) =</span>
              <input
                id="left-input"
                value={left}
                onChange={(e) => setLeft(e.target.value)}
                maxLength={500}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
              />
            </div>
            <label className="field-label" htmlFor="right-input">
              Cabang kanan <span className="label-detail">x ≥ a</span>
            </label>
            <div className="expression-field">
              <span aria-hidden="true">R(x) =</span>
              <input
                id="right-input"
                value={right}
                onChange={(e) => setRight(e.target.value)}
                maxLength={500}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
              />
            </div>
            <label className="field-label" htmlFor="point-input">
              Titik sambung a
            </label>
            <div className="expression-field point-field">
              <span aria-hidden="true">a =</span>
              <input
                id="point-input"
                value={a}
                onChange={(e) => setA(e.target.value)}
                maxLength={100}
                autoComplete="off"
                spellCheck={false}
              />
            </div>
            <p className="field-hint">Cabang kiri dan kanan maksimal berderajat dua.</p>
            <ErrorMessage message={error} />
            <button className="primary-button" type="submit">
              Periksa diferensiabilitas
              <Icon name="arrow" />
            </button>
          </form>
          <div className="examples">
            <span className="field-label">Bandingkan tiga kemungkinan</span>
            <div className="example-buttons">
              {piecewiseExamples.map((example) => (
                <button key={example.label} type="button" onClick={() => useExample(example)}>
                  {example.label}
                  <span aria-hidden="true">↗</span>
                </button>
              ))}
            </div>
          </div>
          <InputGuide piecewise />
          <button
            type="button"
            className="reset-button"
            onClick={() => useExample(piecewiseExamples[0])}
          >
            <Icon name="reset" size={15} />
            Kembali ke awal
          </button>
        </section>
        <div className="concept-note">
          <span className="concept-symbol">↔</span>
          <p>
            <strong>Kontinu belum tentu diferensiabel.</strong> Fungsi juga harus memiliki turunan
            kiri dan kanan yang sama dan bernilai hingga.
          </p>
        </div>
      </aside>
      <div className="output-column">
        {result ? (
          <>
            <section
              className="card result-card piecewise-result"
              aria-label="Hasil pemeriksaan diferensiabilitas"
            >
              <div className="section-heading">
                <span className="card-eyebrow">HASIL PEMERIKSAAN</span>
                <span className="rule-badge">
                  Di titik <MathFormula latex={`a=${fractionLatex(result.a)}`} />
                </span>
              </div>
              {stale && (
                <p className="stale-notice" role="status">
                  Input berubah. Klik Periksa diferensiabilitas untuk memperbarui hasil di bawah.
                </p>
              )}
              <div className={`verdict ${result.differentiable ? 'positive' : 'negative'}`}>
                <span className="verdict-icon">
                  <Icon name={result.differentiable ? 'check' : 'info'} size={22} />
                </span>
                <div>
                  <h2>
                    {result.differentiable ? 'Fungsi diferensiabel' : 'Fungsi tidak diferensiabel'}
                  </h2>
                  <p>{result.reason}</p>
                </div>
              </div>
              <div className="piecewise-definition">
                <MathFormula latex={result.inputLatex} block />
              </div>
              <div className="metrics-grid">
                <Metric label="Nilai fungsi" latex={`f(a)=${result.valueLatex}`} />
                <Metric label="Limit kiri" latex={`L(a)=${result.leftLimitLatex}`} />
                <Metric label="Limit kanan" latex={`R(a)=${result.rightLimitLatex}`} />
                <Metric
                  label="Turunan kiri"
                  latex={`f'_-(a)=${result.leftDerivativeLatex}`}
                  note={!result.continuous ? 'Tidak ada sebagai nilai hingga' : undefined}
                />
                <Metric label="Turunan kanan" latex={`f'_+(a)=${result.rightDerivativeLatex}`} />
                <div className="metric">
                  <span>Kontinuitas</span>
                  <strong className={`continuity-label ${result.continuous ? 'yes' : 'no'}`}>
                    {result.continuous ? 'Kontinu' : 'Tidak kontinu'}
                  </strong>
                </div>
              </div>
              <Steps steps={result.steps} />
            </section>
            {active && (
              <Suspense fallback={graphFallback}>
                <FunctionGraph key={revision} piecewise={result} />
              </Suspense>
            )}
          </>
        ) : (
          <EmptyResult />
        )}
        <span className="sr-only" role="status">
          {result && !stale
            ? `Pemeriksaan selesai. ${result.differentiable ? 'Fungsi diferensiabel.' : 'Fungsi tidak diferensiabel.'} ${result.reason}`
            : ''}
        </span>
      </div>
    </div>
  );
}

function Metric({ label, latex, note }: { label: string; latex: string; note?: string }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <MathFormula latex={latex} />
      {note && <small>{note}</small>}
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState<'derivative' | 'piecewise'>('derivative');
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const onTabKey = (event: React.KeyboardEvent, index: number) => {
    let next: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') next = 1 - index;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = 1;
    if (next !== null) {
      event.preventDefault();
      setTab(next === 0 ? 'derivative' : 'piecewise');
      tabs.current[next]?.focus();
    }
  };
  return (
    <>
      <a className="skip-link" href="#calculator">
        Langsung ke kalkulator
      </a>
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="./" aria-label="Diferensia, beranda">
            <span className="brand-mark">
              f<span>′</span>
            </span>
            <span>
              Diferensia<span className="brand-period">.</span>
            </span>
          </a>
          <div className="header-right">
            <span className="course-label">
              Matematika Dasar <span>/</span> Kasus D
            </span>
            <a href="#konsep" className="concept-link">
              <Icon name="book" size={16} />
              Tentang konsep
            </a>
          </div>
        </div>
      </header>
      <main className="page-container">
        <section className="hero">
          <div>
            <div className="hero-eyebrow">
              <span className="small-dot" /> RUANG EKSPLORASI MATEMATIKA
            </div>
            <h1>
              Pahami perubahan.
              <br />
              <span>Ikuti setiap langkah.</span>
            </h1>
            <p>
              Eksplorasi turunan dan diferensiabilitas dengan perhitungan
              <br className="desktop-br" /> yang jelas, langkah runtut, dan grafik yang berbicara.
            </p>
          </div>
          <div className="hero-formula" aria-hidden="true">
            <span className="formula-label">SEBUAH PERUBAHAN KECIL</span>
            <MathFormula latex={"f(x)\\;\\longrightarrow\\; f'(x)"} />
            <div className="formula-caption">
              <span className="caption-line" />
              Buka cara baru melihat fungsi.
            </div>
          </div>
        </section>
        <div className="calculator-heading">
          <div className="tabs" role="tablist" aria-label="Pilih kalkulator">
            {(['derivative', 'piecewise'] as const).map((value, index) => (
              <button
                key={value}
                id={`tab-${value}`}
                ref={(el) => {
                  tabs.current[index] = el;
                }}
                type="button"
                role="tab"
                aria-selected={tab === value}
                aria-controls={`panel-${value}`}
                tabIndex={tab === value ? 0 : -1}
                className={tab === value ? 'active' : ''}
                onClick={() => setTab(value)}
                onKeyDown={(event) => onTabKey(event, index)}
              >
                <span className="tab-math" aria-hidden="true">
                  {index === 0 ? 'f′' : '{'}
                </span>
                {index === 0 ? 'Kalkulator turunan' : 'Diferensiabilitas'}
              </button>
            ))}
          </div>
          <span className="exact-label">
            <span className="small-dot" />
            Hasil eksak, pemahaman utuh
          </span>
        </div>
        <div id="calculator">
          <div
            id="panel-derivative"
            role="tabpanel"
            aria-labelledby="tab-derivative"
            hidden={tab !== 'derivative'}
          >
            <DerivativeCalculator active={tab === 'derivative'} />
          </div>
          <div
            id="panel-piecewise"
            role="tabpanel"
            aria-labelledby="tab-piecewise"
            hidden={tab !== 'piecewise'}
          >
            <PiecewiseCalculator active={tab === 'piecewise'} />
          </div>
        </div>
        <section className="concept-section" id="konsep">
          <div className="concept-section-title">
            <span className="card-eyebrow">CATATAN KONSEP</span>
            <h2>Rumus di balik hasilnya.</h2>
            <p>Kenali aturan yang digunakan pada setiap perhitungan.</p>
          </div>
          <div className="formula-notes">
            <div>
              <span>01 / ATURAN PANGKAT</span>
              <MathFormula latex={'\\frac{d}{dx}(x^n)=nx^{n-1}'} block />
            </div>
            <div>
              <span>02 / ATURAN HASIL KALI</span>
              <MathFormula latex="(uv)'=u'v+uv'" block />
            </div>
            <div>
              <span>03 / ATURAN HASIL BAGI</span>
              <MathFormula latex={"\\left(\\frac{u}{v}\\right)'=\\frac{u'v-uv'}{v^2}"} block />
              <small>Dengan v(x) ≠ 0.</small>
            </div>
          </div>
          <p className="differentiability-note">
            <strong>Syarat diferensiabilitas di a:</strong> fungsi kontinu, serta turunan kiri dan
            kanan ada, bernilai hingga, dan sama. Grafik membantu melihat pola; kesimpulan tetap
            berdasarkan perhitungan.
          </p>
        </section>
      </main>
      <footer className="site-footer">
        <div>
          <span className="footer-brand">Diferensia.</span>
          <span>Dibuat untuk memahami, bukan sekadar menghitung.</span>
        </div>
        <span>QUIZ 3 · MATEMATIKA DASAR</span>
      </footer>
    </>
  );
}
