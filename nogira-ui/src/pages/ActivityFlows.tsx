export default function ActivityFlows() {
  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 12 }}>Activity Flows</h2>
      <p style={{ fontSize: 14, color: '#667085', marginBottom: 20 }}>
        Activity flows define the workflow states and transitions for different activity types.
        Configure how activities move through different stages (e.g., To Do → In Progress → Done).
      </p>
      <div style={placeholderStyle}>
        <p style={{ fontSize: 16, fontWeight: 500, color: '#667085' }}>Coming soon</p>
        <p style={{ fontSize: 14, color: '#98A2B3' }}>
          This feature will allow you to create and manage workflow states and transitions.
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

