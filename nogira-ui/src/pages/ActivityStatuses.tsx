export default function ActivityStatuses() {
  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 12 }}>Activity Statuses</h2>
      <p style={{ fontSize: 14, color: '#667085', marginBottom: 20 }}>
        Activity statuses define the available states for activities in workflows.
        Create and manage custom statuses like "To Do", "In Progress", "Done", "Blocked", etc.
        Each status can have a category (TO_DO, IN_PROGRESS, DONE) and custom colors.
      </p>
      <div style={placeholderStyle}>
        <p style={{ fontSize: 16, fontWeight: 500, color: '#667085' }}>Coming soon</p>
        <p style={{ fontSize: 14, color: '#98A2B3' }}>
          This feature will allow you to create and customize activity statuses.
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

