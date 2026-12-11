import { describe, it, expect } from 'vitest';
import { serializeArchitecture } from '../../features/architecture/import-export';

describe('ImportExport', () => {
  it('serializes architecture to JSON and YAML cleanly', () => {
    const sample = {
      schemaVersion: '1.0',
      nodes: [{ id: 'c1', type: 'client', label: 'Clients', position: { x: 0, y: 0 }, config: {} }],
      edges: [],
    };

    const jsonText = serializeArchitecture(sample, 'json');
    expect(JSON.parse(jsonText).nodes[0].id).toBe('c1');

    const yamlText = serializeArchitecture(sample, 'yaml');
    expect(yamlText).toContain('schemaVersion');
    expect(yamlText).toContain('client');
  });
});
