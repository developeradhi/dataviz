import { useMemo, useState } from 'react';

import { getThemeById } from '@grafana/data';
import { Box, Button, GlobalStyles, Stack, Text, ThemeContext } from '@grafana/ui';
import { version } from '@grafana/viz-renderer/standalone';

import type { View } from '../links.ts';
import { Example } from './Example.tsx';

export function Playground({ initial }: { initial: View }) {
  const [mode, setMode] = useState(new URL(location.href).searchParams.get('theme') === 'light' ? 'light' : 'dark');
  const nextMode = mode === 'dark' ? 'light' : 'dark';
  const [view, setView] = useState(initial);
  const [resetCount, setResetCount] = useState(0);
  const [drafts] = useState(
    () => new Map<number, string>(initial.doc === undefined ? [] : [[initial.idx, initial.doc]])
  );
  const theme = useMemo(() => {
    const base = getThemeById(`visual_refresh_${mode}`);
    return { ...base, flags: { ...base.flags, visualDesignRefresh: true } };
  }, [mode]);
  return (
    <ThemeContext.Provider value={theme}>
      <GlobalStyles />
      <Box display="flex" direction="column" gap={2} padding={{ xs: 1, lg: 2 }} minHeight="100dvh">
        <header>
          <Stack justifyContent="space-between" alignItems="center" wrap="wrap">
            <Stack alignItems="center">
              <img src="./logo.svg" width="34" height="34" alt="" />
              <Text element="h1" variant="h4">
                Grafana VizKit playground
              </Text>
              <Text color="secondary" variant="bodySmall">
                v1 · Renderer {version}
              </Text>
            </Stack>
            <Button
              variant="secondary"
              tooltip={`Switch to ${nextMode} theme`}
              onClick={() => setMode(nextMode)}
              icon={
                <svg
                  aria-hidden="true"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {nextMode === 'light' ? (
                    <>
                      <circle cx="12" cy="12" r="4" />
                      <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5" />
                    </>
                  ) : (
                    <path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z" />
                  )}
                </svg>
              }
            />
          </Stack>
        </header>
        <Example
          key={`${view.idx}-${resetCount}`}
          view={view}
          select={(idx) => {
            if (idx === view.idx) {
              drafts.delete(idx);
              // Drop pasted data immediately, even if reloading TestData fails.
              history.replaceState(null, '', location.pathname + location.search);
              setResetCount((n) => n + 1);
            }
            setView({ idx });
          }}
          drafts={drafts}
        />
      </Box>
    </ThemeContext.Provider>
  );
}
