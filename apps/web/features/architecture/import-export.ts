import { ArchitectureDefinition } from '../../types/architecture';
import yaml from 'js-yaml';

export const exportArchitecture = (arch: ArchitectureDefinition, format: 'json' | 'yaml') => {
  const content = format === 'json' ? JSON.stringify(arch, null, 2) : yaml.dump(arch);
  const blob = new Blob([content], { type: format === 'json' ? 'application/json' : 'text/yaml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `architecture.${format}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const importArchitecture = async (file: File): Promise<ArchitectureDefinition> => {
  const text = await file.text();
  const data = file.name.endsWith('.yaml') || file.name.endsWith('.yml') ? yaml.load(text) : JSON.parse(text);
  // Basic validation could go here
  return data as ArchitectureDefinition;
};
