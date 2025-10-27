import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, CheckCircle } from 'lucide-react';
import WizardContainer from './WizardContainer';
import { WizardProps } from './types/wizard.types';

interface WorkspaceSettingsWizardProps {
  workspaceId: string;
  initialConfiguration?: {
    activityTypeSchemeId?: string;
    activityFlowSchemaId?: string;
    fieldSchemeId?: string;
    screenSchemeId?: string;
  };
  onClose: () => void;
}

export default function WorkspaceSettingsWizard({ workspaceId, initialConfiguration, onClose }: WorkspaceSettingsWizardProps) {
  const navigate = useNavigate();
  const [showCompletionModal, setShowCompletionModal] = useState(false);

  const handleComplete = () => {
    setShowCompletionModal(true);
  };

  const handleModalConfirm = () => {
    setShowCompletionModal(false);
    onClose();
    // Note: Parent component (WorkspaceSettings) will refresh data via fetchData
    // We don't need to reload the page - just close wizard and return to view
  };

  const handleWizardClose = () => {
    onClose();
  };

  return (
    <>
      <div style={overlayStyle}>
        <div style={modalStyle}>
          {/* Header */}
          <div style={headerStyle}>
            <h2 style={titleStyle}>Configure Workspace</h2>
            <button onClick={onClose} style={closeButtonStyle}>
              <X size={20} />
            </button>
          </div>

          {/* Wizard Content */}
          <WizardContainer
            workspaceId={workspaceId}
            initialConfiguration={initialConfiguration}
            onComplete={handleComplete}
            onCancel={handleWizardClose}
          />
        </div>
      </div>

      {/* Completion Modal */}
      {showCompletionModal && (
        <div style={overlayStyle}>
          <div style={completionModalStyle}>
            <div style={completionContentStyle}>
              <CheckCircle size={48} color="#10B981" />
              <h3 style={completionTitleStyle}>Configuration Complete!</h3>
              <p style={completionTextStyle}>
                Your workspace has been successfully configured and is ready to use.
              </p>
              <button onClick={handleModalConfirm} style={completionButtonStyle}>
                Continue to Settings
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

const overlayStyle: React.CSSProperties = {
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: 'rgba(0, 0, 0, 0.5)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 1000
};

const modalStyle: React.CSSProperties = {
  backgroundColor: '#fff',
  borderRadius: 12,
  width: '90%',
  maxWidth: 1000,
  maxHeight: '90vh',
  overflow: 'auto',
  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
};

const headerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '24px 32px',
  borderBottom: '1px solid #EAECF0'
};

const titleStyle: React.CSSProperties = {
  fontSize: 20,
  fontWeight: 600,
  color: '#111827',
  margin: 0
};

const closeButtonStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 8,
  borderRadius: 6,
  color: '#6B7280',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center'
};

const completionModalStyle: React.CSSProperties = {
  backgroundColor: '#fff',
  borderRadius: 12,
  width: 400,
  padding: 32,
  textAlign: 'center',
  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
};

const completionContentStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 16
};

const completionTitleStyle: React.CSSProperties = {
  fontSize: 18,
  fontWeight: 600,
  color: '#111827',
  margin: 0
};

const completionTextStyle: React.CSSProperties = {
  fontSize: 14,
  color: '#6B7280',
  margin: 0,
  lineHeight: 1.5
};

const completionButtonStyle: React.CSSProperties = {
  backgroundColor: '#000',
  color: '#fff',
  border: 'none',
  borderRadius: 6,
  padding: '10px 20px',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
  marginTop: 8
};
