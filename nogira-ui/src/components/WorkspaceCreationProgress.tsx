import { useEffect, useState } from 'react';
import { CheckCircle, Loader } from 'lucide-react';

interface WorkspaceCreationProgressProps {
  workspaceName: string;
  workspaceType: string;
  currentStage: number;
  isComplete: boolean;
  onClose: () => void;
}

const stages = [
  { label: 'Creating workspace...', icon: Loader },
  { label: 'Cloning Activity Type Scheme...', icon: Loader },
  { label: 'Cloning Field Scheme...', icon: Loader },
  { label: 'Cloning Screen Scheme & Screens...', icon: Loader },
  { label: 'Cloning Flow Schema...', icon: Loader },
  { label: '✨ Congratulations! Workspace created successfully', icon: CheckCircle },
];

export default function WorkspaceCreationProgress({
  workspaceName,
  workspaceType,
  currentStage,
  isComplete,
  onClose,
}: WorkspaceCreationProgressProps) {
  const [currentStageIndex, setCurrentStageIndex] = useState(0);

  // Animate through stages
  useEffect(() => {
    if (currentStage === stages.length) {
      setCurrentStageIndex(stages.length - 1);
      return;
    }
    setCurrentStageIndex(Math.max(0, currentStage));
  }, [currentStage]);

  // Auto-close after success message
  useEffect(() => {
    if (isComplete) {
      const timer = setTimeout(() => {
        onClose();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [isComplete, onClose]);

  const workspaceTypeLabel = workspaceType?.replace('_', ' ') || 'Development';
  const finalMessage = isComplete
    ? `Your "${workspaceName}" ${workspaceTypeLabel.toLowerCase()} workspace is ready!`
    : `Creating your ${workspaceTypeLabel.toLowerCase()} workspace...`;

  return (
    <div style={overlayStyle}>
      <div style={modalStyle}>
        <div style={headerStyle}>
          <h3 style={titleStyle}>Setting up workspace</h3>
          <div style={typeBadgeStyle}>
            {workspaceTypeLabel.toUpperCase()}
          </div>
        </div>

        <div style={contentStyle}>
          <p style={descriptionStyle}>{finalMessage}</p>

          <div style={stagesListStyle}>
            {stages.map((stage, index) => {
              const StageIcon = stage.icon;
              const isActive = index === currentStageIndex;
              const isCompleted = index < currentStageIndex;

              return (
                <div
                  key={index}
                  style={{
                    ...stageItemStyle,
                    background: isActive || isCompleted ? '#F9FAFB' : 'transparent',
                    opacity: index > currentStageIndex ? 0.5 : 1,
                  }}
                >
                  <div style={iconContainerStyle}>
                    {isCompleted ? (
                      <CheckCircle size={20} style={{ color: '#10B981' }} />
                    ) : isActive ? (
                      <StageIcon size={20} className="spin" style={{ color: '#3B82F6' }} />
                    ) : (
                      <div style={pendingIconStyle} />
                    )}
                  </div>
                  <span style={{
                    ...stageLabelStyle,
                    fontWeight: isActive ? 600 : 400,
                    color: isCompleted ? '#10B981' : isActive ? '#3B82F6' : '#667085',
                  }}>
                    {stage.label}
                  </span>
                </div>
              );
            })}
          </div>

          {isComplete && (
            <div style={successBoxStyle}>
              <CheckCircle size={24} style={{ color: '#10B981' }} />
              <div style={successContentStyle}>
                <div style={successTitleStyle}>Workspace created successfully!</div>
                <div style={successTextStyle}>
                  Your workspace is ready to use with default configurations.
                </div>
              </div>
            </div>
          )}

          {!isComplete && (
            <div style={progressBarContainerStyle}>
              <div
                style={{
                  ...progressBarStyle,
                  width: `${(currentStageIndex / (stages.length - 1)) * 100}%`,
                }}
              />
            </div>
          )}
        </div>

        {isComplete && (
          <div style={footerStyle}>
            <button onClick={onClose} style={closeButtonStyle}>
              Close
            </button>
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        .spin {
          animation: spin 1s linear infinite;
        }
      `}</style>
    </div>
  );
}

const overlayStyle: React.CSSProperties = {
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  background: 'rgba(0, 0, 0, 0.5)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 9999,
};

const modalStyle: React.CSSProperties = {
  background: '#fff',
  borderRadius: 12,
  width: 520,
  maxHeight: '90vh',
  overflow: 'auto',
  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
};

const headerStyle: React.CSSProperties = {
  padding: '24px 24px 16px',
  borderBottom: '1px solid #EAECF0',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
};

const titleStyle: React.CSSProperties = {
  fontSize: 18,
  fontWeight: 600,
  margin: 0,
  color: '#111827',
};

const typeBadgeStyle: React.CSSProperties = {
  padding: '4px 12px',
  borderRadius: 12,
  background: '#EFF6FF',
  color: '#1E40AF',
  fontSize: 11,
  fontWeight: 600,
  textTransform: 'uppercase',
};

const contentStyle: React.CSSProperties = {
  padding: 24,
};

const descriptionStyle: React.CSSProperties = {
  fontSize: 14,
  color: '#667085',
  marginBottom: 24,
  textAlign: 'center',
};

const stagesListStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  marginBottom: 24,
};

const stageItemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  padding: '12px 16px',
  borderRadius: 8,
  transition: 'all 0.2s',
};

const iconContainerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  width: 24,
  height: 24,
};

const pendingIconStyle: React.CSSProperties = {
  width: 8,
  height: 8,
  borderRadius: '50%',
  background: '#E5E7EB',
};

const stageLabelStyle: React.CSSProperties = {
  fontSize: 14,
  transition: 'all 0.2s',
};

const progressBarContainerStyle: React.CSSProperties = {
  height: 4,
  background: '#E5E7EB',
  borderRadius: 2,
  overflow: 'hidden',
};

const progressBarStyle: React.CSSProperties = {
  height: '100%',
  background: '#3B82F6',
  borderRadius: 2,
  transition: 'width 0.3s ease',
};

const successBoxStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 16,
  padding: 16,
  background: '#F0FDF4',
  border: '1px solid #86EFAC',
  borderRadius: 8,
  marginBottom: 16,
};

const successContentStyle: React.CSSProperties = {
  flex: 1,
};

const successTitleStyle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 600,
  color: '#166534',
  marginBottom: 4,
};

const successTextStyle: React.CSSProperties = {
  fontSize: 13,
  color: '#15803D',
};

const footerStyle: React.CSSProperties = {
  padding: '16px 24px',
  borderTop: '1px solid #EAECF0',
  display: 'flex',
  justifyContent: 'flex-end',
};

const closeButtonStyle: React.CSSProperties = {
  padding: '8px 20px',
  background: '#111827',
  color: '#fff',
  border: 'none',
  borderRadius: 6,
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};

