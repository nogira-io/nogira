export interface WizardStep {
  id: number;
  title: string;
  component: React.ComponentType<any>;
}

export interface WizardState {
  currentStep: number;
  completedSteps: number[];
  data: {
    activityTypeSchemeId?: string;
    activityFlowSchemaId?: string;
    fieldSchemeId?: string;
    screenSchemeId?: string;
  };
}

export interface ActivityType {
  id: string;
  name: string;
  key: string;
  icon: string;
  color: string;
  description?: string;
}

export interface ActivityTypeScheme {
  id: string;
  name: string;
  description?: string;
  levels: ActivityTypeSchemeLevel[];
}

export interface ActivityTypeSchemeLevel {
  id: string;
  name: string;
  level: number;
  assignments: ActivityTypeSchemeAssignment[];
}

export interface ActivityTypeSchemeAssignment {
  id: string;
  activityType: ActivityType;
}

export interface ActivityFlow {
  id: string;
  name: string;
  description?: string;
  latestPublishedVersionNumber: number;
}

export interface ActivityFlowSchema {
  id: string;
  name: string;
  description?: string;
  assignments: ActivityFlowAssignment[];
}

export interface ActivityFlowAssignment {
  id: string;
  activityType: ActivityType;
  activityFlow: ActivityFlow;
}

export interface Field {
  id: string;
  name: string;
  key: string;
  type: string;
  isSystem: boolean;
  description?: string;
}

export interface FieldScheme {
  id: string;
  name: string;
  description?: string;
  fields: Field[];
}

export interface Screen {
  id: string;
  name: string;
  description?: string;
  fields: Field[];
}

export interface ScreenScheme {
  id: string;
  name: string;
  description?: string;
  assignments: ScreenAssignment[];
}

export interface ScreenAssignment {
  id: string;
  activityType: ActivityType;
  screen: Screen;
}

export interface WizardProps {
  workspaceId: string;
  onComplete: () => void;
  onCancel: () => void;
}

