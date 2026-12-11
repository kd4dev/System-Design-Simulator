import yaml from 'js-yaml';

export function serializeArchitecture(arch: Record<string, any>, format: 'json' | 'yaml'): string {
  return format === 'json' ? JSON.stringify(arch, null, 2) : yaml.dump(arch);
}

export function downloadTextFile(content: string, filename: string, format: 'json' | 'yaml'): void {
  const mimeType = format === 'json' ? 'application/json' : 'text/yaml';
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportArchitecture(
  arch: Record<string, any>,
  format: 'json' | 'yaml',
  filename = `architecture.${format}`
): void {
  const content = serializeArchitecture(arch, format);
  downloadTextFile(content, filename, format);
}

export async function importArchitecture(file: File): Promise<Record<string, any>> {
  const text = await file.text();
  const data = file.name.endsWith('.yaml') || file.name.endsWith('.yml') ? yaml.load(text) : JSON.parse(text);
  if (!data || typeof data !== 'object') {
    throw new Error('Invalid architecture file');
  }
  return data as Record<string, any>;
}
