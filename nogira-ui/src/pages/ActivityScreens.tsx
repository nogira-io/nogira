export default function ActivityScreens() {
  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 12 }}>Activity Screens</h2>
      <p style={{ fontSize: 14, color: '#667085', marginBottom: 20 }}>
        Activity screens define the layout and field arrangement for create, edit, and view operations.
        Configure which fields appear and in what order when users interact with activities.
      </p>
      <div style={placeholderStyle}>
        <p style={{ fontSize: 16, fontWeight: 500, color: '#667085' }}>Coming soon</p>
        <p style={{ fontSize: 14, color: '#98A2B3' }}>
          This feature will allow you to design custom screen layouts for your activities.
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

