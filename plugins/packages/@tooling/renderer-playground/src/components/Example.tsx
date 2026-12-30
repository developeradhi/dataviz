import { useDeferredValue, useState } from 'react';

import { Box, Button, Combobox, Stack, Text } from '@grafana/ui';

import { type Drafts, pretty } from '../drafts.ts';
import { cases, config } from '../examples.ts';
import { useExampleData } from '../hooks/useExampleData.ts';
import { useViewUrl } from '../hooks/useViewUrl.ts';
import { Inspector } from '../Inspector.tsx';
import type { View } from '../links.ts';
import { SplitPane } from '../SplitPane.tsx';
import { Configuration } from './Configuration.tsx';
import { Bar, Panel } from './Panel.tsx';
import { Preview } from './Preview.tsx';
import { SnapshotModal } from './SnapshotModal.tsx';

const options = cases.map(({ group, label, description }, value) => ({ group, label, description, value }));

const time = (t: number) =>
  new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

export function Example({ view, select, drafts }: { view: View; select: (idx: number) => void; drafts: Drafts }) {
  const { idx } = view;
  const [draft, setDoc] = useState(() => drafts.get(idx) ?? pretty(config(idx)));
  const [editing, setEditing] = useState(false);

  const doc = useDeferredValue(draft);
  const { isTestData, refresh, loading, error, current, data, hasTime, apply } = useExampleData(view);
  const linkError = useViewUrl(idx, doc, data, current?.source, hasTime, loading);
  return (
    <>
      <nav>
        <Stack alignItems="center" wrap="wrap">
          <label htmlFor="case">Scenario</label>
          <Box width="320px" maxWidth="100%">
            <Combobox
              id="case"
              options={options}
              value={options[idx]}
              onChange={(option) => {
                if (option.value !== idx) {
                  select(option.value);
                }
              }}
            />
          </Box>
          <Button variant="secondary" onClick={() => select(idx)}>
            Reset example
          </Button>
          {isTestData && (
            <Button disabled={loading} onClick={refresh}>
              Refresh data
            </Button>
          )}
        </Stack>
      </nav>
      {linkError && (
        <Text role="alert" color="warning">
          {linkError}
        </Text>
      )}
      <Box element="main" display="flex" flex={{ xs: '0 0 auto', lg: '1 0 0' }} minHeight={{ xs: 0, lg: '446px' }}>
        <SplitPane direction="row" label="Resize editor" fraction={0.41} minimum={320} secondaryMinimum={360}>
          <Configuration idx={idx} drafts={drafts} onChange={setDoc} />
          <SplitPane direction="column" label="Resize preview" fraction={0.69} minimum={260} secondaryMinimum={170}>
            <Preview
              scenario={cases[idx]}
              replaced={!!current && !isTestData && current.source !== 'Local fixture'}
              doc={doc}
              data={data}
              loading={loading}
              error={data ? '' : error}
            />
            <Panel>
              <Bar title="Data frames">
                <Button
                  id="raw"
                  size="sm"
                  variant="secondary"
                  disabled={loading || !data}
                  onClick={() => setEditing(true)}
                >
                  Edit or paste data
                </Button>
              </Bar>
              {error && data && (
                <Box paddingX={1}>
                  <Text role="alert" color="warning">
                    Using previous data. {error}
                  </Text>
                </Box>
              )}
              {current && (
                <>
                  <Box paddingX={1}>
                    <Text variant="bodySmall" color="secondary">
                      {current.rows.length} numeric fields · {current.source}
                      {hasTime && ` / ${time(current.data.range.from)} – ${time(current.data.range.to)}`}
                    </Text>
                  </Box>
                  <Inspector rows={current.rows} />
                </>
              )}
            </Panel>
          </SplitPane>
        </SplitPane>
      </Box>
      {editing && data && <SnapshotModal data={data} onApply={apply} onDismiss={() => setEditing(false)} />}
    </>
  );
}
