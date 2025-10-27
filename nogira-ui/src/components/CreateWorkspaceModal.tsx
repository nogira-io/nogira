import { useState, useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import WorkspaceCreationProgress from './WorkspaceCreationProgress';

interface CreateWorkspaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: () => void;
}

type User = {
  id: string;
  email: string;
  fullName?: string;
};

type Workspace = {
  id: string;
  name: string;
  slug: string;
  type: string;
};

export default function CreateWorkspaceModal({ isOpen, onClose, onCreated }: CreateWorkspaceModalProps) {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [key, setKey] = useState('');
  const [type, setType] = useState<string>('DEVELOPMENT');
  const [description, setDescription] = useState('');
  const [administratorId, setAdministratorId] = useState('');
  const [parentId, setParentId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showProgress, setShowProgress] = useState(false);
  const [progressStage, setProgressStage] = useState(0);
  const [progressComplete, setProgressComplete] = useState(false);
  
  // Data fetching
  const [users, setUsers] = useState<User[]>([]);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const searchTimeoutRef = useRef<number | null>(null);

  // Fetch current user and set as default administrator
  useEffect(() => {
    if (isOpen) {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const token = localStorage.getItem('token');
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      // Fetch current user
      fetch(`${base}/api/auth/me`, { 
        credentials: 'include',
        headers,
      })
        .then(r => {
          if (!r.ok) throw new Error('Unauthorized');
          return r.json();
        })
        .then(user => {
          if (user && user.id) {
            setCurrentUser(user);
            setSelectedUser(user);
            setAdministratorId(user.id);
          }
        })
        .catch(err => {
          console.error('Failed to fetch current user:', err);
        });
      
      // Fetch all users
      fetch(`${base}/api/system/users`, { 
        credentials: 'include',
        headers,
      })
        .then(r => {
          if (!r.ok) throw new Error('Failed to fetch users');
          return r.json();
        })
        .then(data => setUsers(Array.isArray(data) ? data : []))
        .catch(err => {
          console.error('Failed to fetch users:', err);
          setUsers([]);
        });
      
      // Fetch workspaces for parent selector
      fetch(`${base}/api/workspaces`, { 
        credentials: 'include',
        headers,
      })
        .then(r => {
          if (!r.ok) throw new Error('Failed to fetch workspaces');
          return r.json();
        })
        .then(data => setWorkspaces(Array.isArray(data) ? data : []))
        .catch(err => {
          console.error('Failed to fetch workspaces:', err);
          setWorkspaces([]);
        });
    }
  }, [isOpen]);

  // Auto-generate key from name (uppercase, no spaces, max 12 chars)
  useEffect(() => {
    if (name) {
      const generatedKey = name
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 12);
      setKey(generatedKey);
    }
  }, [name]);

  // Debounced user search
  const handleUserSearch = (query: string) => {
    setUserSearchQuery(query);
    
    // Clear existing timeout
    if (searchTimeoutRef.current) {
      window.clearTimeout(searchTimeoutRef.current);
    }
    
    // Show dropdown if query is not empty
    setShowUserDropdown(query.length > 0);
    
    // Don't search if query is empty
    if (!query) {
      return;
    }
    
    // Debounce: wait 300ms before searching
    searchTimeoutRef.current = window.setTimeout(() => {
      // Search is already handled by filteredUsers
    }, 300);
  };

  // Filter users based on search query - show top 5, ordered by created date
  const filteredUsers = users
    .filter(user => {
      if (!userSearchQuery) return false;
      const query = userSearchQuery.toLowerCase();
      return (
        (user.email && user.email.toLowerCase().includes(query)) ||
        (user.fullName && user.fullName.toLowerCase().includes(query))
      );
    })
    .slice(0, 5);

  // Handle user selection
  const handleSelectUser = (user: User) => {
    setSelectedUser(user);
    setAdministratorId(user.id);
    setUserSearchQuery('');
    setShowUserDropdown(false);
  };

  // Handle clear selection
  const handleClearUser = () => {
    setSelectedUser(null);
    setAdministratorId('');
    setUserSearchQuery('');
    setShowUserDropdown(false);
  };

  // Filter workspaces for parent selector (only Portfolio/Program based on type)
  const availableParents = workspaces.filter(w => {
    if (type === 'DEVELOPMENT') {
      // Development can be under Portfolio or Program
      return w.type === 'PORTFOLIO' || w.type === 'PROGRAM';
    }
    if (type === 'PROGRAM') {
      // Program can only be under Portfolio
      return w.type === 'PORTFOLIO';
    }
    return false;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name || !key) {
      setError('Name and Key are required');
      return;
    }

    if (!/^[A-Z0-9]{1,12}$/.test(key)) {
      setError('Key must be uppercase letters/numbers only, max 12 characters');
      return;
    }

    if (!administratorId) {
      setError('Administrator is required');
      return;
    }

    setLoading(true);

    // Show progress modal if workspace type has a template (not CUSTOM)
    const hasTemplate = type !== 'CUSTOM';
    if (hasTemplate) {
      setShowProgress(true);
      setProgressStage(1); // Start with "Creating workspace..."
    }

    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const token = localStorage.getItem('token');
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const payload: any = { 
        name, 
        key, 
        type, 
        description,
        administratorId,
      };
      
      // Add parent if type is DEVELOPMENT or PROGRAM and a parent is selected
      if ((type === 'DEVELOPMENT' || type === 'PROGRAM') && parentId) {
        payload.parentId = parentId;
      }
      
      // Simulate progress updates during creation
      if (hasTemplate) {
        setProgressStage(2); // "Cloning Activity Type Scheme..."
        await new Promise(resolve => setTimeout(resolve, 500));
        
        setProgressStage(3); // "Cloning Field Scheme..."
        await new Promise(resolve => setTimeout(resolve, 500));
        
        setProgressStage(4); // "Cloning Screen Scheme & Screens..."
        await new Promise(resolve => setTimeout(resolve, 800));
        
        setProgressStage(5); // "Cloning Flow Schema..."
        await new Promise(resolve => setTimeout(resolve, 500));
      }
      
      const response = await fetch(`${base}/api/workspaces`, {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify(payload),
      });

      let createdWorkspace;
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data?.message || 'Failed to create workspace');
        setLoading(false);
        setShowProgress(false);
        return;
      }

      // Get the created workspace data
      createdWorkspace = await response.json();
      console.log('Created workspace:', createdWorkspace);
      
      // Extract workspace ID (could be in different locations in response)
      const workspaceId = createdWorkspace.id || createdWorkspace.workspace?.id || createdWorkspace.data?.id;
      console.log('Workspace ID:', workspaceId);
      
      if (!workspaceId) {
        console.error('No workspace ID found in response:', createdWorkspace);
        setError('Failed to get workspace ID from response');
        setLoading(false);
        setShowProgress(false);
        return;
      }

      // Check if schemes were cloned
      const schemesCloned = createdWorkspace.schemesCloned || createdWorkspace.hasTemplate;

      // Update progress to completion
      if (hasTemplate) {
        setProgressStage(6); // Show final "Congratulations!" message
        setProgressComplete(true);
      }

      // Wait a moment to show success message, then redirect
      setTimeout(() => {
        // Success - reset form
        setName('');
        setKey('');
        setType('DEVELOPMENT');
        setDescription('');
        setAdministratorId('');
        setParentId('');
        setSelectedUser(null);
        setUserSearchQuery('');
        setShowUserDropdown(false);
        setLoading(false);
        onCreated?.();
        
        // Navigate to workspace settings
        navigate(`/workspaces/${workspaceId}/settings`);
      }, hasTemplate ? 2000 : 500);
    } catch (err) {
      setError('Network error. Please try again.');
      setLoading(false);
      setShowProgress(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      {showProgress && (
        <WorkspaceCreationProgress
          workspaceName={name}
          workspaceType={type}
          currentStage={progressStage}
          isComplete={progressComplete}
          onClose={() => {
            setShowProgress(false);
            setProgressStage(0);
            setProgressComplete(false);
            onClose();
          }}
        />
      )}
      
      <div style={overlayStyle} onClick={onClose}>
      <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
        <div style={headerStyle}>
          <h3 style={{ fontSize: 18, fontWeight: 600 }}>Create Workspace</h3>
          <button onClick={onClose} style={closeBtnStyle}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 16 }}>
          {error && <div style={errorStyle}>{error}</div>}

          <div>
            <label style={labelStyle}>Workspace Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Engineering Team"
              style={inputStyle}
              required
            />
          </div>

          <div>
            <label style={labelStyle}>Workspace Key *</label>
            <input
              type="text"
              value={key}
              onChange={(e) => setKey(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12))}
              placeholder="e.g., ENG"
              style={inputStyle}
              maxLength={12}
              required
            />
            <div style={{ fontSize: 12, color: '#667085', marginTop: 4 }}>
              Uppercase letters and numbers only, max 12 characters
            </div>
          </div>

          <div>
            <label style={labelStyle}>Workspace Type *</label>
            <select value={type} onChange={(e) => setType(e.target.value)} style={selectStyle} required>
              <option value="PORTFOLIO">Portfolio</option>
              <option value="PROGRAM">Program</option>
              <option value="DEVELOPMENT">Development</option>
              <option value="SERVICE_DESK">Service Management</option>
              <option value="CUSTOM">Custom</option>
            </select>
          </div>

          {/* Parent Workspace Selector for DEVELOPMENT and PROGRAM */}
          {(type === 'DEVELOPMENT' || type === 'PROGRAM') && (
            <div>
              <label style={labelStyle}>
                Parent Workspace {type === 'DEVELOPMENT' ? '(Optional)' : '(Optional)'}
              </label>
              <select 
                value={parentId} 
                onChange={(e) => setParentId(e.target.value)} 
                style={selectStyle}
              >
                <option value="">-- None --</option>
                {availableParents.map(w => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.type})
                  </option>
                ))}
              </select>
              <div style={{ fontSize: 12, color: '#667085', marginTop: 4 }}>
                {type === 'DEVELOPMENT' 
                  ? 'Select a Portfolio or Program workspace as parent'
                  : 'Select a Portfolio workspace as parent'}
              </div>
            </div>
          )}

          {/* Administrator User Picker */}
          <div style={{ position: 'relative' }}>
            <label style={labelStyle}>Administrator *</label>
            
            {selectedUser ? (
              // Show selected user with avatar and clear button
              <div style={selectedUserStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
                  <img
                    src={`https://api.dicebear.com/9.x/identicon/svg?seed=${selectedUser.email}`}
                    alt="avatar"
                    width={32}
                    height={32}
                    style={{ borderRadius: '50%' }}
                  />
                  <div>
                    <div style={{ fontWeight: 500, fontSize: 14 }}>
                      {selectedUser.fullName || selectedUser.email}
                    </div>
                    {selectedUser.fullName && (
                      <div style={{ fontSize: 12, color: '#667085' }}>{selectedUser.email}</div>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleClearUser}
                  style={clearButtonStyle}
                  title="Clear selection"
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              // Show search input
              <div>
                <input
                  type="text"
                  value={userSearchQuery}
                  onChange={(e) => handleUserSearch(e.target.value)}
                  onFocus={() => userSearchQuery && setShowUserDropdown(true)}
                  placeholder="Search by name or email..."
                  style={inputStyle}
                />
                
                {showUserDropdown && filteredUsers.length > 0 && (
                  <div style={dropdownStyle}>
                    {filteredUsers.map(user => (
                      <div
                        key={user.id}
                        style={dropdownItemStyle}
                        onClick={() => handleSelectUser(user)}
                      >
                        <img
                          src={`https://api.dicebear.com/9.x/identicon/svg?seed=${user.email}`}
                          alt="avatar"
                          width={32}
                          height={32}
                          style={{ borderRadius: '50%' }}
                        />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 500, fontSize: 14 }}>{user.fullName || user.email}</div>
                          {user.fullName && <div style={{ fontSize: 12, color: '#667085' }}>{user.email}</div>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                
                {showUserDropdown && userSearchQuery && filteredUsers.length === 0 && (
                  <div style={dropdownStyle}>
                    <div style={{ padding: '12px', textAlign: 'center', color: '#667085', fontSize: 13 }}>
                      No users found
                    </div>
                  </div>
                )}
              </div>
            )}
            
            <div style={{ fontSize: 12, color: '#667085', marginTop: 4 }}>
              {selectedUser 
                ? 'This user will be the workspace administrator with full permissions'
                : 'Search by name or email from internal directory'}
            </div>
          </div>

          <div>
            <label style={labelStyle}>Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe this workspace..."
              style={textareaStyle}
              rows={3}
            />
          </div>

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
            <button type="button" onClick={onClose} style={cancelBtnStyle} disabled={loading}>
              Cancel
            </button>
            <button type="submit" style={submitBtnStyle} disabled={loading}>
              {loading ? 'Creating...' : 'Create Workspace'}
            </button>
          </div>
        </form>
      </div>
    </div>
    </>
  );
}

const overlayStyle: React.CSSProperties = {
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  background: 'rgba(0, 0, 0, 0.5)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 2000,
};

const modalStyle: React.CSSProperties = {
  background: '#fff',
  borderRadius: 12,
  padding: 24,
  width: '90%',
  maxWidth: 500,
  boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)',
};

const headerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginBottom: 20,
};

const closeBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 4,
  color: '#667085',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 14,
  fontWeight: 500,
  marginBottom: 6,
  color: '#344054',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  fontSize: 14,
  outline: 'none',
};

const selectStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  fontSize: 14,
  outline: 'none',
  cursor: 'pointer',
};

const textareaStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  fontSize: 14,
  outline: 'none',
  fontFamily: 'inherit',
  resize: 'vertical',
};

const cancelBtnStyle: React.CSSProperties = {
  padding: '10px 20px',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  background: '#fff',
  color: '#344054',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};

const submitBtnStyle: React.CSSProperties = {
  padding: '10px 20px',
  border: 'none',
  borderRadius: 8,
  background: '#111827',
  color: '#fff',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};

const errorStyle: React.CSSProperties = {
  background: '#FEF3F2',
  color: '#B42318',
  padding: '10px 12px',
  borderRadius: 8,
  fontSize: 13,
};

const dropdownStyle: React.CSSProperties = {
  position: 'absolute',
  top: '100%',
  left: 0,
  right: 0,
  marginTop: 4,
  background: '#fff',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
  maxHeight: 200,
  overflowY: 'auto',
  zIndex: 1000,
};

const dropdownItemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  padding: '10px 12px',
  cursor: 'pointer',
  borderBottom: '1px solid #F2F4F7',
  transition: 'background 0.15s',
};

const selectedUserStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '10px 12px',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  background: '#F9FAFB',
};

const clearButtonStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 4,
  color: '#667085',
  display: 'flex',
  alignItems: 'center',
  borderRadius: 4,
  transition: 'background 0.15s',
};

