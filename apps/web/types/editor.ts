import { ComponentType, ComponentCategory } from './architecture';
export type { ComponentType, ComponentCategory };
export interface ComponentDefinition {
  type: ComponentType;
  label: string;
  category: ComponentCategory;
  icon: string;
  description: string;
  defaultConfig: any;
  handles: any[];
  color: string;
}
export interface EditorCommand {
  type: string;
  data: any;
}
