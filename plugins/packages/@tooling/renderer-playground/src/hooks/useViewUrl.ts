import { useEffect, useState } from 'react';

import { useTheme2 } from '@grafana/ui';

import type { Snapshot } from '../data.ts';
import { viewUrl } from '../links.ts';

export function useViewUrl(
  idx: number,
  doc: string,
  data: Snapshot | undefined,
  source: string | undefined,
  hasTime: boolean | undefined,
  loading: boolean
) {
  const {
    colors: { mode },
  } = useTheme2();
  const [linkError, setLinkError] = useState('');
  useEffect(() => {
    if (loading) {
      return;
    }
    let active = true;
    const state = {
      idx,
      doc,
      to: hasTime ? data?.range.to : undefined,
      data: source === 'Local fixture' ? undefined : data,
    };
    viewUrl(new URL(location.href), state, mode)
      .then((url) => {
        if (!active) {
          return;
        }
        history.replaceState(null, '', url);
        setLinkError('');
      })
      .catch(() => {
        if (!active) {
          return;
        }
        history.replaceState(null, '', location.pathname);
        setLinkError('This view could not be saved in the URL. Try a smaller snapshot.');
      });
    return () => {
      active = false;
    };
  }, [idx, doc, source, data, hasTime, mode, loading]);
  return linkError;
}
