import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { derivativeGraph, graphExtent, piecewiseGraph } from '../math/graph';
import { evaluatePolynomial, type DerivativeResult, type PiecewiseResult } from '../math/engine';
import { Icon } from './Icon';

const colors = { f: '#24634d', df: '#b37133', left: '#24634d', right: '#8a6bb1' };
const format = (n: number) =>
  Number.isFinite(n)
    ? Number(n.toPrecision(4)).toLocaleString('id-ID', { maximumSignificantDigits: 4 })
    : '—';

type Props =
  | { derivative: DerivativeResult; piecewise?: never }
  | { derivative?: never; piecewise: PiecewiseResult };

export function FunctionGraph(props: Props) {
  const center = props.piecewise?.a.valueOf() ?? 0;
  const [range, setRange] = useState<[number, number]>([center - 5, center + 5]);
  const [rangeInput, setRangeInput] = useState([String(center - 5), String(center + 5)]);
  const [rangeError, setRangeError] = useState('');
  const [showFirst, setShowFirst] = useState(true);
  const [showSecond, setShowSecond] = useState(true);
  const isPiecewise = !!props.piecewise;
  const firstKey = isPiecewise ? 'left' : 'f';
  const secondKey = isPiecewise ? 'right' : 'df';
  const data = useMemo(
    () =>
      props.piecewise
        ? piecewiseGraph(props.piecewise, ...range)
        : derivativeGraph(props.derivative!, ...range),
    [props.piecewise, props.derivative, range],
  );
  const extent = useMemo(() => {
    const keys: ('f' | 'df' | 'left' | 'right')[] = [];
    if (showFirst) keys.push(firstKey);
    if (showSecond) keys.push(secondKey);
    return graphExtent(data, keys);
  }, [data, firstKey, secondKey, showFirst, showSecond]);
  const applyRange = (e: React.FormEvent) => {
    e.preventDefault();
    const [min, max] = rangeInput.map(Number);
    if (
      rangeInput.some((v) => !v.trim()) ||
      !Number.isFinite(min) ||
      !Number.isFinite(max) ||
      min >= max ||
      !Number.isFinite(max - min) ||
      max - min < 1e-8
    ) {
      setRangeError(
        'Isi batas angka yang valid; batas kiri harus lebih kecil dari batas kanan (selisih minimal 0,00000001).',
      );
      return;
    }
    setRangeError('');
    setRange([min, max]);
  };
  return (
    <section className="card graph-card" aria-label="Grafik fungsi">
      <div className="section-heading">
        <div className="heading-with-icon">
          <span className="icon-tile">
            <Icon name="chart" />
          </span>
          <div>
            <h2>Visualisasi fungsi</h2>
            <p>Arahkan kursor untuk melihat nilai.</p>
          </div>
        </div>
        <span className="subtle-badge">INTERAKTIF</span>
      </div>
      <div className="graph-legends">
        <label>
          <input
            type="checkbox"
            checked={showFirst}
            onChange={(e) => setShowFirst(e.target.checked)}
          />
          <span className="legend-line" style={{ background: colors[firstKey] }} />
          {isPiecewise ? 'Cabang kiri · L(x)' : 'Fungsi · f(x)'}
        </label>
        <label>
          <input
            type="checkbox"
            checked={showSecond}
            onChange={(e) => setShowSecond(e.target.checked)}
          />
          <span className="legend-line dashed" style={{ background: colors[secondKey] }} />
          {isPiecewise ? 'Cabang kanan · R(x)' : 'Turunan · f′(x)'}
        </label>
      </div>
      <div
        className="chart-area"
        role="img"
        aria-label={
          isPiecewise
            ? 'Grafik cabang kiri dan kanan dengan titik sambung terbuka dan tertutup'
            : 'Grafik fungsi dan turunan pertama'
        }
      >
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <LineChart
            data={data}
            margin={{ top: 12, right: 16, bottom: 8, left: -12 }}
            accessibilityLayer
          >
            <CartesianGrid stroke="#e9ede7" strokeDasharray="3 4" />
            <XAxis
              dataKey="x"
              type="number"
              domain={range}
              allowDataOverflow
              tickFormatter={format}
              tickLine={false}
              axisLine={false}
              minTickGap={30}
              tick={{ fontSize: 11, fill: '#7c837d' }}
            />
            <YAxis
              type="number"
              domain={extent}
              allowDataOverflow
              tickFormatter={format}
              tickLine={false}
              axisLine={false}
              width={65}
              tick={{ fontSize: 11, fill: '#7c837d' }}
            />
            <Tooltip
              formatter={(value, name) => [
                value == null ? 'Tidak terdefinisi' : format(Number(value)),
                String(name),
              ]}
              labelFormatter={(value) => `x = ${format(Number(value))}`}
              contentStyle={{ borderRadius: 12, borderColor: '#dbe3da', fontSize: 12 }}
            />
            <ReferenceLine y={0} stroke="#bdc8bd" />
            <ReferenceLine x={0} stroke="#bdc8bd" />
            {props.derivative?.roots
              .filter((r) => r.value >= range[0] && r.value <= range[1])
              .map((r, i) => (
                <ReferenceLine key={i} x={r.value} stroke="#b37133" strokeDasharray="3 5" />
              ))}
            {props.piecewise && <ReferenceLine x={center} stroke="#aeb9ad" strokeDasharray="3 5" />}
            {showFirst && (
              <Line
                type="linear"
                dataKey={firstKey}
                name={isPiecewise ? 'L(x)' : 'f(x)'}
                stroke={colors[firstKey]}
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 4 }}
                connectNulls={false}
                isAnimationActive={false}
              />
            )}
            {showSecond && (
              <Line
                type="linear"
                dataKey={secondKey}
                name={isPiecewise ? 'R(x)' : 'f′(x)'}
                stroke={colors[secondKey]}
                strokeWidth={2.2}
                strokeDasharray="6 4"
                dot={false}
                activeDot={{ r: 4 }}
                connectNulls={false}
                isAnimationActive={false}
              />
            )}
            {props.piecewise && showFirst && (
              <ReferenceDot
                x={center}
                y={evaluatePolynomial(props.piecewise.left, center) ?? NaN}
                r={5}
                fill="white"
                stroke={colors.left}
                strokeWidth={2}
                ifOverflow="hidden"
              />
            )}
            {props.piecewise && showSecond && (
              <ReferenceDot
                x={center}
                y={evaluatePolynomial(props.piecewise.right, center) ?? NaN}
                r={5}
                fill={colors.right}
                stroke="white"
                strokeWidth={1.5}
                ifOverflow="hidden"
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <form className="range-controls" onSubmit={applyRange}>
        <span>Rentang x</span>
        <label className="sr-only" htmlFor="range-min">
          Batas kiri grafik
        </label>
        <input
          id="range-min"
          type="number"
          step="any"
          value={rangeInput[0]}
          onChange={(e) => setRangeInput([e.target.value, rangeInput[1]])}
        />
        <span className="range-dash">—</span>
        <label className="sr-only" htmlFor="range-max">
          Batas kanan grafik
        </label>
        <input
          id="range-max"
          type="number"
          step="any"
          value={rangeInput[1]}
          onChange={(e) => setRangeInput([rangeInput[0], e.target.value])}
        />
        <button type="submit" className="small-button">
          Terapkan
        </button>
      </form>
      {rangeError && (
        <p className="inline-error" role="alert">
          {rangeError}
        </p>
      )}
      <p className="graph-footnote">
        {isPiecewise
          ? '○ Cabang kiri tidak memuat a. ● Cabang kanan memuat a. Kesimpulan dihitung secara eksak, bukan dari grafik.'
          : 'Grafik menggunakan sampel numerik; nilai ekstrem dapat terpotong agar kurva terbaca. Garis putus vertikal menandai x yang dikecualikan.'}
      </p>
    </section>
  );
}
