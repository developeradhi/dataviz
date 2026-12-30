import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { useTheme2 } from '@grafana/ui';
import type { RenderHandle, RenderState } from '@grafana/viz-renderer/standalone';
import { render } from '@grafana/viz-renderer/standalone';

import type { Snapshot } from '../data.ts';

const warmedVisualizations = new Set<string>();

export function usePreview(doc: string, data: Snapshot | undefined, loading: boolean) {
	const chart = useRef<HTMLDivElement>(null);
	const handle = useRef<RenderHandle>(null);
	const {
		colors: { mode },
	} = useTheme2();
	const [state, setState] = useState<RenderState>();
	const [timing, setTiming] = useState<{ ms: number; warmupMs?: number }>();
	const [problem, setProblem] = useState('');
	const [description, setDescription] = useState<unknown>();
	useLayoutEffect(
		() => () => {
			handle.current?.destroy();
			handle.current = null;
		},
		[]
	);
	useEffect(() => {
		const element = chart.current;
		if (!(element && data) || loading) {
			return;
		}
		let observer: MutationObserver | undefined;
		try {
			const draft = JSON.parse(doc);
			if (draft?.specVersion !== 1 || !draft.panel?.type || 'data' in draft) {
				throw new Error('Use specVersion 1 and panel.type. Edit query results in Edit or paste data.');
			}
			const spec = { ...draft, data, theme: mode };
			setDescription(draft.panel.description);
			// onState skips consecutive ready states. The renderer writes data-viz-state on every draw.
			const { seriesType, pieType, heatmapLayout, streamChartType } = draft.panel.options ?? {};
			const key = JSON.stringify([draft.panel.type, seriesType, pieType, heatmapLayout, streamChartType]);
			let warmupMs: number | undefined;
			setTiming(undefined);
			let start: number;
			observer = new MutationObserver(() => {
				const status = element.dataset.vizState;
				if (status === 'rendering') {
					return;
				}
				// First use can include lazy initialization. Time a fresh update after the first successful draw.
				if (status === 'ready' && !warmedVisualizations.has(key) && handle.current) {
					warmupMs = performance.now() - start;
					warmedVisualizations.add(key);
					start = performance.now();
					handle.current.update(spec);
					return;
				}
				observer?.disconnect();
				if (status === 'ready') {
					setTiming({ ms: performance.now() - start, warmupMs });
				}
			});
			observer.observe(element, { attributes: true, attributeFilter: ['data-viz-state'] });
			start = performance.now();
			if (handle.current) {
				handle.current.update(spec);
			} else {
				handle.current = render(element, spec, { onState: setState });
			}
			setProblem('');
		} catch (e) {
			observer?.disconnect();
			setProblem(e instanceof Error ? e.message : String(e));
		}
		return () => observer?.disconnect();
	}, [doc, data, mode, loading]);
	return { chart, state, timing, problem, description };
}
