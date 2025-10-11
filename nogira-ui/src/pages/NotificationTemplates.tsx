export default function NotificationTemplates() {
  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 12 }}>Notification Templates</h2>
      <p style={{ fontSize: 14, color: '#667085', marginBottom: 20 }}>
        Notification templates define the content and format of email and in-app notifications.
        Create reusable templates with variables for activity events, mentions, and updates.
      </p>
      <div style={placeholderStyle}>
        <p style={{ fontSize: 16, fontWeight: 500, color: '#667085' }}>Coming soon</p>
        <p style={{ fontSize: 14, color: '#98A2B3' }}>
          This feature will allow you to create and customize notification templates.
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

