import { useState, useEffect } from 'react';
import { WizardState, WizardStep, WizardProps } from './types/wizard.types';
import ActivityTypesStep from './steps/ActivityTypesStep';
import ActivityFlowsStep from './steps/ActivityFlowsStep';
import FieldsStep from './steps/FieldsStep';
import ScreensStep from './steps/ScreensStep';

const steps: WizardStep[] = [
  { id: 1, title: 'Activity Types', component: ActivityTypesStep },
  { id: 2, title: 'Activity Flows', component: ActivityFlowsStep },
  { id: 3, title: 'Fields', component: FieldsStep },
  { id: 4, title: 'Screens', component: ScreensStep },
];

export default function WizardContainer({ workspaceId, onComplete, onCancel }: WizardProps) {
  const [wizardState, setWizardState] = useState<WizardState>({
    currentStep: 1,
    completedSteps: [],
    data: {}
  });

  // Load state from localStorage on mount
  useEffect(() => {
    const savedState = localStorage.getItem(`wizard-state-${workspaceId}`);
    if (savedState) {
      try {
        const parsedState = JSON.parse(savedState);
        setWizardState(parsedState);
      } catch (error) {
        console.error('Failed to parse saved wizard state:', error);
      }
    }
  }, [workspaceId]);

  // Save state to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem(`wizard-state-${workspaceId}`, JSON.stringify(wizardState));
  }, [wizardState, workspaceId]);

  const goToStep = (stepNumber: number) => {
    setWizardState(prev => ({
      ...prev,
      currentStep: stepNumber
    }));
  };

  const goToNextStep = () => {
    if (wizardState.currentStep < steps.length) {
      setWizardState(prev => ({
        ...prev,
        currentStep: prev.currentStep + 1,
        completedSteps: [...prev.completedSteps, prev.currentStep]
      }));
    }
  };

  const goToPreviousStep = () => {
    if (wizardState.currentStep > 1) {
      setWizardState(prev => ({
        ...prev,
        currentStep: prev.currentStep - 1
      }));
    }
  };

  const updateWizardData = (data: Partial<WizardState['data']>) => {
    setWizardState(prev => ({
      ...prev,
      data: { ...prev.data, ...data }
    }));
  };

  const handleComplete = () => {
    // Clear saved state
    localStorage.removeItem(`wizard-state-${workspaceId}`);
    onComplete();
  };

  const currentStep = steps.find(step => step.id === wizardState.currentStep);

  if (!currentStep) {
    return <div>Invalid step</div>;
  }

  const CurrentStepComponent = currentStep.component;

  return (
    <div style={containerStyle}>
      {/* Progress Indicator */}
      <div style={progressStyle}>
        {steps.map((step, index) => (
          <div key={step.id} style={progressItemStyle}>
            <div style={{
              ...progressStepStyle,
              backgroundColor: wizardState.currentStep >= step.id ? '#000' : '#E5E7EB',
              color: wizardState.currentStep >= step.id ? '#fff' : '#6B7280'
            }}>
              {step.id}
            </div>
            <span style={{
              ...progressLabelStyle,
              color: wizardState.currentStep >= step.id ? '#000' : '#6B7280'
            }}>
              {step.title}
            </span>
            {index < steps.length - 1 && (
              <div style={{
                ...progressLineStyle,
                backgroundColor: wizardState.currentStep > step.id ? '#000' : '#E5E7EB'
              }} />
            )}
          </div>
        ))}
      </div>

      {/* Step Content */}
      <div style={contentStyle}>
        <CurrentStepComponent
          workspaceId={workspaceId}
          wizardState={wizardState}
          onNext={goToNextStep}
          onPrevious={goToPreviousStep}
          onComplete={handleComplete}
          onCancel={onCancel}
          updateData={updateWizardData}
        />
      </div>
    </div>
  );
}

const containerStyle: React.CSSProperties = {
  padding: '24px 32px',
  maxWidth: 1200,
  margin: '0 auto'
};

const progressStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  marginBottom: 32,
  padding: '20px 0',
  borderBottom: '1px solid #EAECF0'
};

const progressItemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  position: 'relative'
};

const progressStepStyle: React.CSSProperties = {
  width: 32,
  height: 32,
  borderRadius: '50%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: 14,
  fontWeight: 600,
  marginRight: 8
};

const progressLabelStyle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 500,
  marginRight: 16
};

const progressLineStyle: React.CSSProperties = {
  width: 40,
  height: 2,
  marginRight: 16
};

const contentStyle: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  padding: 24,
  minHeight: 400
};
