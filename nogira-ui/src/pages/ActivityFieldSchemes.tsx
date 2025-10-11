export default function ActivityFieldSchemes() {
  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 12 }}>Activity Field Schemes</h2>
      <p style={{ fontSize: 14, color: '#667085', marginBottom: 20 }}>
        Activity field schemes determine which fields are available for different activity types.
        Configure field visibility, requirements, and context based on activity type and workspace.
      </p>
      <div style={placeholderStyle}>
        <p style={{ fontSize: 16, fontWeight: 500, color: '#667085' }}>Coming soon</p>
        <p style={{ fontSize: 14, color: '#98A2B3' }}>
          This feature will allow you to create field configuration schemes for your activities.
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

