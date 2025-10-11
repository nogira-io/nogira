export default function PermissionSchemes() {
  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 12 }}>Permission Schemes</h2>
      <p style={{ fontSize: 14, color: '#667085', marginBottom: 20 }}>
        Permission schemes define what actions users can perform based on their roles.
        Configure granular permissions for viewing, creating, editing, deleting activities,
        managing workspace settings, and more.
      </p>
      <div style={placeholderStyle}>
        <p style={{ fontSize: 16, fontWeight: 500, color: '#667085' }}>Coming soon</p>
        <p style={{ fontSize: 14, color: '#98A2B3' }}>
          This feature will allow you to create and manage permission schemes.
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

