import { useMemo } from 'react';
import katex from 'katex';

export function MathFormula({
  latex,
  className = '',
  block = false,
}: {
  latex: string;
  className?: string;
  block?: boolean;
}) {
  const html = useMemo(
    () =>
      katex.renderToString(latex, {
        displayMode: block,
        throwOnError: false,
        strict: 'ignore',
        trust: false,
        output: 'htmlAndMathml',
      }),
    [latex, block],
  );
  return (
    <span
      className={`math-formula ${block ? 'math-block' : ''} ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
