export default function ActivityFlowSchemes() {
  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 12 }}>Activity Flow Schemes</h2>
      <p style={{ fontSize: 14, color: '#667085', marginBottom: 20 }}>
        Activity flow schemes map specific activity types to their workflows.
        Define which workflow should be used for each type of activity in your workspaces.
      </p>
      <div style={placeholderStyle}>
        <p style={{ fontSize: 16, fontWeight: 500, color: '#667085' }}>Coming soon</p>
        <p style={{ fontSize: 14, color: '#98A2B3' }}>
          This feature will allow you to create schemes that associate activity types with workflows.
        </p>
      </div>
    </div>
  );
}

const placeholderStyle: React.CSSProperties = {
  border: '1px dashed #EAECF0',
  borderRadius: 12,
  padding: 48,
  textAlign: 'center',
  background: '#FAFBFC',
};

