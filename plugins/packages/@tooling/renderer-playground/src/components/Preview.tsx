import { Box, Text } from '@grafana/ui';

import type { Snapshot } from '../data.ts';
import type { Example as Scenario } from '../examples.ts';
import { usePreview } from '../hooks/usePreview.ts';
import { renderColor } from '../timing.ts';
import { Bar, Panel } from './Panel.tsx';
import { PanelInfo } from './PanelInfo.tsx';

export function Preview({
  doc,
  data,
  loading,
  error,
  scenario,
  replaced,
}: {
  doc: string;
  data?: Snapshot;
  loading: boolean;
  error: string;
  scenario: Scenario;
  replaced: boolean;
}) {
  const { chart, state, timing, problem, description } = usePreview(doc, data, loading);
  const renderMs = timing?.ms;
  const message = problem || state?.error?.message || error;
  const warmup = timing?.warmupMs === undefined ? '' : ` (${timing.warmupMs.toFixed(1)} ms warm-up)`;
  const ready = timing ? `Rendered in ${timing.ms.toFixed(1)} ms${warmup}` : 'Rendering…';
  const labels = { ready, 'no-data': 'No data', error: 'Error' };
  let label = state ? labels[state.state] : 'Rendering…';
  if (problem) {
    label = state ? 'Last valid preview' : 'Cannot render';
  }
  if (error) {
    label = 'Cannot render';
  }
  if (loading) {
    label = 'Loading…';
  }
  const color = !loading && state?.state === 'ready' && renderMs !== undefined ? renderColor(renderMs) : 'secondary';
  return (
    <Panel>
      <Bar title="Preview" info={<PanelInfo description={description} scenario={scenario} replaced={replaced} />}>
        <Text role="status" color={message ? 'error' : color} variant="bodySmall">
          {label}
        </Text>
      </Bar>
      {message && (
        <Box padding={1} role="alert">
          <Text color="error">{message}</Text>
        </Box>
      )}
      <div className="panel-body" ref={chart} />
    </Panel>
  );
}
