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

export default function WizardContainer({ workspaceId, initialConfiguration, onComplete, onCancel }: WizardProps & { initialConfiguration?: any }) {
  const [wizardState, setWizardState] = useState<WizardState>({
    currentStep: 1,
    completedSteps: [],
    data: initialConfiguration || {}
  });

  // Load state from localStorage on mount, but only if initialConfiguration is not provided
  useEffect(() => {
    // Only use saved state if no initial configuration is provided
    if (!initialConfiguration || Object.keys(initialConfiguration).length === 0) {
      const savedState = localStorage.getItem(`wizard-state-${workspaceId}`);
      if (savedState) {
        try {
          const parsedState = JSON.parse(savedState);
          setWizardState(parsedState);
        } catch (error) {
          console.error('Failed to parse saved wizard state:', error);
        }
      }
    }
  }, [workspaceId, initialConfiguration]);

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
      const newStep = wizardState.currentStep + 1;
      setWizardState(prev => ({
        ...prev,
        currentStep: newStep,
        completedSteps: [...prev.completedSteps, prev.currentStep]
      }));
      
      // If this was the last step, trigger completion
      if (newStep > steps.length) {
        setTimeout(() => handleComplete(), 0);
      }
    } else {
      // Already on last step, trigger completion
      handleComplete();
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
    // Use setTimeout to ensure state has been updated
    setTimeout(() => {
      const complete = async () => {
        try {
          // Get the latest state from localStorage or use current state
          const savedState = localStorage.getItem(`wizard-state-${workspaceId}`);
          const state = savedState ? JSON.parse(savedState) : wizardState;
          
          // Save the configuration to the backend
          const token = localStorage.getItem('token');
          const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
          
          const payload = {
            activityTypeSchemeId: state.data.activityTypeSchemeId,
            activityFlowSchemaId: state.data.activityFlowSchemaId,
            fieldSchemeId: state.data.fieldSchemeId,
            screenSchemeId: state.data.screenSchemeId
          };
          
          console.log('Wizard payload:', payload);
          console.log('Wizard state:', state);
          
          const response = await fetch(`${base}/api/workspaces/${workspaceId}/schemes`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(payload)
          });

          if (!response.ok) {
            const error = await response.json();
            console.error('Failed to save workspace configuration:', error);
            alert('Failed to save workspace configuration. Please try again.');
            return;
          }

          // Clear saved state and call onComplete
          localStorage.removeItem(`wizard-state-${workspaceId}`);
          onComplete();
        } catch (error) {
          console.error('Failed to save workspace configuration:', error);
          alert('Failed to save workspace configuration. Please try again.');
        }
      };
      
      complete();
    }, 100);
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
