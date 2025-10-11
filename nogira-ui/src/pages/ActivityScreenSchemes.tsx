export default function ActivityScreenSchemes() {
  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 12 }}>Activity Screen Schemes</h2>
      <p style={{ fontSize: 14, color: '#667085', marginBottom: 20 }}>
        Activity screen schemes map activity types to specific screen configurations.
        Define which screens should be used for create, edit, and view operations for each activity type.
      </p>
      <div style={placeholderStyle}>
        <p style={{ fontSize: 16, fontWeight: 500, color: '#667085' }}>Coming soon</p>
        <p style={{ fontSize: 14, color: '#98A2B3' }}>
          This feature will allow you to create schemes that associate screens with activity types.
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

