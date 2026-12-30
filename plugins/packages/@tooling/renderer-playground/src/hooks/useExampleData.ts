import { useCallback, useEffect, useState } from 'react';

import type { Snapshot } from '../data.ts';
import { cases, snapshot } from '../examples.ts';
import { numericRows } from '../Inspector.tsx';
import type { View } from '../links.ts';

async function loadExample({ idx, data, to }: View, signal: AbortSignal): Promise<Snapshot> {
  if (data) {
    return data;
  }
  if (cases[idx].dataSource === 'testdata') {
    const res = await fetch('/live', { signal });
    if (!res.ok) {
      throw new Error(`${await res.text()}. Check local Grafana or choose a local fixture.`);
    }
    return res.json();
  }
  return snapshot(idx, to);
}

export function useExampleData(view: View) {
  const { idx } = view;
  const isTestData = cases[idx].dataSource === 'testdata';
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [current, setSnapshot] = useState<{ data: Snapshot; rows: ReturnType<typeof numericRows>; source: string }>();
  const data = current?.data;
  const hasTime =
    data &&
    Object.values(data.results).some((result) =>
      result.frames?.some((frame) => frame.schema.fields.some((field) => field.type === 'time'))
    );
  const apply = useCallback((data: Snapshot, source: string) => {
    setSnapshot({ data, source, rows: numericRows(data) });
    setError('');
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const input = refresh ? { idx } : view;
    loadExample(input, signal)
      .then((next) => {
        if (!signal.aborted) {
          apply(next, input.data ? 'Shared snapshot' : isTestData ? 'Grafana TestData · Random walk' : 'Local fixture');
        }
      })
      .catch((e) => {
        if (!signal.aborted) {
          setError(e instanceof Error ? e.message : String(e));
        }
      })
      .finally(() => {
        if (!signal.aborted) {
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [idx, isTestData, refresh, view, apply]);
  return {
    isTestData,
    refresh: () => {
      setLoading(true);
      setError('');
      setRefresh((n) => n + 1);
    },
    loading,
    error,
    current,
    data,
    hasTime,
    apply,
  };
}
