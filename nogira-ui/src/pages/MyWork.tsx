import { Briefcase } from 'lucide-react';

export default function MyWork() {
  return (
    <div style={containerStyle}>
      <div style={contentStyle}>
        <Briefcase size={48} style={{ color: '#F59E0B', marginBottom: 16 }} />
        <h2 style={titleStyle}>Coming Soon</h2>
        <p style={descriptionStyle}>
          My Work will show all activities assigned to you across all workspaces. 
          You'll be able to filter by status, priority, due date, and more.
        </p>
      </div>
    </div>
  );
}

const containerStyle: React.CSSProperties = {
  padding: '24px 32px'
};

const contentStyle: React.CSSProperties = {
  maxWidth: 600,
  margin: '0 auto',
  textAlign: 'center',
  padding: 60,
  background: '#FEF3C7',
  border: '1px solid #F59E0B',
  borderRadius: 12
};

const titleStyle: React.CSSProperties = {
  fontSize: 24,
  fontWeight: 600,
  marginBottom: 12,
  color: '#111827'
};

const descriptionStyle: React.CSSProperties = {
  fontSize: 14,
  lineHeight: 1.6,
  color: '#344054'
};


