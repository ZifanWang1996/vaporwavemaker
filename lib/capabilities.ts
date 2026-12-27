import type { CapabilityContract, CapabilityRunner } from './capability-runtime';
import { exportCover, exportSeries } from './cover-operations';
import { siteConfig } from './site-config';

export const operationRunners: Record<string, CapabilityRunner> = {
  cover: exportCover,
  series: exportSeries,
};

export const capabilityContracts: CapabilityContract[] = (siteConfig.toolSpecs ?? []).map(spec => {
  const series = spec.id === 'series';
  return {
    id: spec.id, title: spec.title, summary: spec.jtbd, operation: spec.id, params: {},
    execution: spec.execution, privacy: spec.privacy, privacyNote: spec.privacyNote,
    inputs: spec.inputs.map(input => input.kind === 'file' ? {...input, accept: ['image/jpeg','image/png','image/webp'], multiple: series} : input),
    outputs: [{kind: 'file', label: spec.output.label, mimeType: series ? 'application/zip' : 'image/png', downloadName: series ? 'cover-series.zip' : 'vaporwave-cover.png'}],
    states: {idle: spec.output.label, working: series ? 'Preparing series…' : 'Encoding PNG…', success: 'Download ready.', error: 'Export failed.', empty: 'Choose a photo first.'},
    validation: [], limits: {maxItems: series ? 5 : 1}, telemetry: [],
  };
});

export const capabilityRunners: Record<string, CapabilityRunner> = Object.fromEntries(
  capabilityContracts.map(c => [c.id, operationRunners[c.operation]])
);

export function capabilityById(id?: string): CapabilityContract | undefined {
  return capabilityContracts.find(c => c.id === id);
}
