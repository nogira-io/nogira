export enum WorkspaceType {
  PORTFOLIO = 'PORTFOLIO',
  PROGRAM = 'PROGRAM',
  DEVELOPMENT = 'DEVELOPMENT',
  SERVICE_DESK = 'SERVICE_DESK',
  CUSTOM = 'CUSTOM'
}

export interface WorkspaceTemplate {
  activityTypeScheme: string;
  fieldScheme: string;
  screenScheme: string;
  flowSchema: string;
}

export const WORKSPACE_TEMPLATES: Record<string, WorkspaceTemplate | null> = {
  [WorkspaceType.PORTFOLIO]: {
    activityTypeScheme: 'DEFAULT: Portfolio Type Scheme',
    fieldScheme: 'DEFAULT: Complete Field Scheme',
    screenScheme: 'DEFAULT: Portfolio Screen Scheme',
    flowSchema: 'DEFAULT: Portfolio Flow Scheme'
  },
  [WorkspaceType.PROGRAM]: {
    activityTypeScheme: 'DEFAULT: Program Type Scheme',
    fieldScheme: 'DEFAULT: Program Type Scheme', // Note: This is the field scheme name (might need fix in seeds)
    screenScheme: 'DEFAULT: Program Screen Scheme',
    flowSchema: 'DEFAULT: Program Flow Scheme'
  },
  [WorkspaceType.DEVELOPMENT]: {
    activityTypeScheme: 'DEFAULT: Software Type Scheme',
    fieldScheme: 'DEFAULT: Software Field Scheme',
    screenScheme: 'DEFAULT: Software Screen Scheme',
    flowSchema: 'DEFAULT: Software Flow Scheme'
  },
  [WorkspaceType.SERVICE_DESK]: {
    activityTypeScheme: 'DEFAULT: Service Desk Type Scheme',
    fieldScheme: 'DEFAULT: Service Desk Field Scheme',
    screenScheme: 'DEFAULT: Service Desk Screen Scheme',
    flowSchema: 'DEFAULT: Service Desk Flow Scheme'
  },
  [WorkspaceType.CUSTOM]: null // No default template
};

export function getWorkspaceTemplate(type: string): WorkspaceTemplate | null {
  return WORKSPACE_TEMPLATES[type] || null;
}

