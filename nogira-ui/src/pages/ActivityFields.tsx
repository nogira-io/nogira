export default function ActivityFields() {
  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 12 }}>Activity Fields</h2>
      <p style={{ fontSize: 14, color: '#667085', marginBottom: 20 }}>
        Activity fields define the custom data fields that can be added to activities.
        Create and manage fields like text, numbers, dates, dropdowns, and more to capture relevant information.
      </p>
      <div style={placeholderStyle}>
        <p style={{ fontSize: 16, fontWeight: 500, color: '#667085' }}>Coming soon</p>
        <p style={{ fontSize: 14, color: '#98A2B3' }}>
          This feature will allow you to define custom fields for your activities.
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

