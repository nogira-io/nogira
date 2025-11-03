import { useEffect, useState } from 'react';
import { CheckCircle, XCircle, Clock, Trash2, ExternalLink } from 'lucide-react';

type AccessRequest = {
  id: string;
  email: string;
  fullName: string | null;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'DENIED' | 'EXPIRED';
  requestedAt: string;
  expiresAt: string | null;
  reviewedAt: string | null;
  reviewedBy: string | null;
  notes: string | null;
  reviewedByUser: {
    id: string;
    email: string;
    fullName: string | null;
  } | null;
};

export default function AccessRequests() {
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'DENIED' | 'EXPIRED'>('ALL');
  const [selectedRequest, setSelectedRequest] = useState<AccessRequest | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [decisionNotes, setDecisionNotes] = useState('');
  const [decisionStatus, setDecisionStatus] = useState<'APPROVED' | 'DENIED' | null>(null);
  const [decisionRole, setDecisionRole] = useState<'USER' | 'ADMIN' | 'SYSTEM_ADMIN'>('USER');

  useEffect(() => {
    fetchRequests();
  }, [statusFilter]);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const url = statusFilter === 'ALL' 
        ? `${base}/api/access-requests/admin`
        : `${base}/api/access-requests/admin?status=${statusFilter}`;
      const response = await fetch(url, { credentials: 'include' });
      const data = await response.json();
      setRequests(data.requests || []);
    } catch (error) {
      console.error('Failed to fetch access requests:', error);
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = (request: AccessRequest) => {
    setSelectedRequest(request);
    setDecisionStatus('APPROVED');
    setDecisionNotes('');
  };

  const handleDeny = (request: AccessRequest) => {
    setSelectedRequest(request);
    setDecisionStatus('DENIED');
    setDecisionNotes('');
  };

  const handleConfirmDecision = async () => {
    if (!selectedRequest || !decisionStatus) return;

    setActionLoading(selectedRequest.id);
    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const response = await fetch(`${base}/api/access-requests/admin/${selectedRequest.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          status: decisionStatus,
          notes: decisionNotes.trim() || null,
          role: decisionStatus === 'APPROVED' ? decisionRole : undefined,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        alert(data.message || 'Failed to update request');
        return;
      }

      await fetchRequests();
      setSelectedRequest(null);
      setDecisionStatus(null);
      setDecisionNotes('');
      setDecisionRole('USER');
    } catch (error) {
      console.error('Failed to update request:', error);
      alert('Failed to update request');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (request: AccessRequest) => {
    if (!confirm(`Are you sure you want to delete the access request from ${request.email}?`)) {
      return;
    }

    setActionLoading(request.id);
    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const response = await fetch(`${base}/api/access-requests/admin/${request.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (!response.ok) {
        const data = await response.json();
        alert(data.message || 'Failed to delete request');
        return;
      }

      await fetchRequests();
    } catch (error) {
      console.error('Failed to delete request:', error);
      alert('Failed to delete request');
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING': return '#f59e0b';
      case 'APPROVED': return '#10b981';
      case 'DENIED': return '#ef4444';
      case 'EXPIRED': return '#6b7280';
      default: return '#6b7280';
    }
  };

  const getStatusBgColor = (status: string) => {
    switch (status) {
      case 'PENDING': return '#fef3c7';
      case 'APPROVED': return '#d1fae5';
      case 'DENIED': return '#fee2e2';
      case 'EXPIRED': return '#f3f4f6';
      default: return '#f3f4f6';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const filteredRequests = requests;

  return (
    <div style={container}>
      <div style={header}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 600 }}>Access Requests</h1>
        <div style={filterGroup}>
          {(['ALL', 'PENDING', 'APPROVED', 'DENIED', 'EXPIRED'] as const).map(filter => (
            <button
              key={filter}
              onClick={() => setStatusFilter(filter)}
              style={{
                ...filterButton,
                ...(statusFilter === filter ? activeFilterButton : {}),
              }}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={loadingStyle}>Loading...</div>
      ) : filteredRequests.length === 0 ? (
        <div style={emptyStyle}>No access requests found</div>
      ) : (
        <div style={tableContainer}>
          <table style={table}>
            <thead>
              <tr>
                <th style={th}>Email</th>
                <th style={th}>Name</th>
                <th style={th}>Reason</th>
                <th style={th}>Status</th>
                <th style={th}>Requested</th>
                <th style={th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRequests.map(request => (
                <tr key={request.id}>
                  <td style={td}>{request.email}</td>
                  <td style={td}>{request.fullName || '-'}</td>
                  <td style={{ ...td, maxWidth: 300 }}>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {request.reason}
                    </div>
                  </td>
                  <td style={td}>
                    <span
                      style={{
                        ...statusBadge,
                        color: getStatusColor(request.status),
                        backgroundColor: getStatusBgColor(request.status),
                      }}
                    >
                      {request.status}
                    </span>
                  </td>
                  <td style={td}>{formatDate(request.requestedAt)}</td>
                  <td style={td}>
                    <div style={actionButtons}>
                      {request.status === 'PENDING' && (
                        <>
                          <button
                            onClick={() => handleApprove(request)}
                            style={{ ...actionButton, ...approveButton }}
                            disabled={actionLoading !== null}
                          >
                            <CheckCircle size={16} />
                          </button>
                          <button
                            onClick={() => handleDeny(request)}
                            style={{ ...actionButton, ...denyButton }}
                            disabled={actionLoading !== null}
                          >
                            <XCircle size={16} />
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => handleDelete(request)}
                        style={{ ...actionButton, ...deleteButton }}
                        disabled={actionLoading !== null}
                      >
                        <Trash2 size={16} />
                      </button>
                      <button
                        onClick={() => setSelectedRequest(request)}
                        style={{ ...actionButton, ...viewButton }}
                      >
                        <ExternalLink size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedRequest && (
        <div style={modalOverlay} onClick={() => {
          if (!decisionStatus) {
            setSelectedRequest(null);
          }
        }}>
          <div style={modal} onClick={e => e.stopPropagation()}>
            <div style={modalHeader}>
              <h2 style={{ margin: 0 }}>Access Request Details</h2>
              <button
                onClick={() => {
                  setSelectedRequest(null);
                  setDecisionStatus(null);
                  setDecisionNotes('');
                }}
                style={closeButton}
              >
                ×
              </button>
            </div>
            <div style={modalBody}>
              <div style={detailRow}>
                <strong>Email:</strong> {selectedRequest.email}
              </div>
              <div style={detailRow}>
                <strong>Name:</strong> {selectedRequest.fullName || '-'}
              </div>
              <div style={detailRow}>
                <strong>Status:</strong>
                <span
                  style={{
                    ...statusBadge,
                    marginLeft: 8,
                    color: getStatusColor(selectedRequest.status),
                    backgroundColor: getStatusBgColor(selectedRequest.status),
                  }}
                >
                  {selectedRequest.status}
                </span>
              </div>
              <div style={detailRow}>
                <strong>Reason:</strong>
                <div style={{ marginTop: 8, padding: 12, background: '#f9fafb', borderRadius: 8, whiteSpace: 'pre-wrap' }}>
                  {selectedRequest.reason}
                </div>
              </div>
              <div style={detailRow}>
                <strong>Requested:</strong> {formatDate(selectedRequest.requestedAt)}
              </div>
              {selectedRequest.expiresAt && (
                <div style={detailRow}>
                  <strong>Expires:</strong> {formatDate(selectedRequest.expiresAt)}
                </div>
              )}
              {selectedRequest.reviewedAt && (
                <>
                  <div style={detailRow}>
                    <strong>Reviewed:</strong> {formatDate(selectedRequest.reviewedAt)}
                  </div>
                  {selectedRequest.reviewedByUser && (
                    <div style={detailRow}>
                      <strong>Reviewed by:</strong> {selectedRequest.reviewedByUser.email}
                    </div>
                  )}
                </>
              )}
              {selectedRequest.notes && (
                <div style={detailRow}>
                  <strong>Notes:</strong>
                  <div style={{ marginTop: 8, padding: 12, background: '#f9fafb', borderRadius: 8, whiteSpace: 'pre-wrap' }}>
                    {selectedRequest.notes}
                  </div>
                </div>
              )}

              {selectedRequest.status === 'PENDING' && !decisionStatus && (
                <div style={modalActions}>
                  <button onClick={() => handleApprove(selectedRequest)} style={{ ...modalButton, ...approveButton }}>
                    <CheckCircle size={16} style={{ marginRight: 8 }} />
                    Approve
                  </button>
                  <button onClick={() => handleDeny(selectedRequest)} style={{ ...modalButton, ...denyButton }}>
                    <XCircle size={16} style={{ marginRight: 8 }} />
                    Deny
                  </button>
                </div>
              )}

              {decisionStatus && (
                <div style={{ marginTop: 24, padding: 16, background: '#f9fafb', borderRadius: 8 }}>
                  <strong style={{ display: 'block', marginBottom: 8 }}>
                    {decisionStatus === 'APPROVED' ? 'Approve' : 'Deny'} Request
                  </strong>
                  {decisionStatus === 'APPROVED' && (
                    <div style={{ marginBottom: 12 }}>
                      <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#344054', marginBottom: 6 }}>
                        Role
                      </label>
                      <select
                        value={decisionRole}
                        onChange={(e) => setDecisionRole(e.target.value as any)}
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 14, outline: 'none', background: '#fff' }}
                      >
                        <option value="USER">User</option>
                        <option value="ADMIN">Admin</option>
                        <option value="SYSTEM_ADMIN">System Admin</option>
                      </select>
                    </div>
                  )}
                  <textarea
                    value={decisionNotes}
                    onChange={e => setDecisionNotes(e.target.value)}
                    placeholder="Optional notes..."
                    style={{
                      width: '100%',
                      minHeight: 80,
                      padding: 8,
                      border: '1px solid #d1d5db',
                      borderRadius: 6,
                      fontSize: 14,
                      fontFamily: 'inherit',
                      resize: 'vertical',
                    }}
                  />
                  <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                    <button
                      onClick={handleConfirmDecision}
                      disabled={actionLoading !== null}
                      style={{
                        ...modalButton,
                        ...(decisionStatus === 'APPROVED' ? approveButton : denyButton),
                      }}
                    >
                      {actionLoading ? 'Processing...' : `Confirm ${decisionStatus === 'APPROVED' ? 'Approval' : 'Denial'}`}
                    </button>
                    <button
                      onClick={() => {
                        setDecisionStatus(null);
                        setDecisionNotes('');
                      }}
                      style={{ ...modalButton, background: '#6b7280', color: 'white' }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const container: React.CSSProperties = {
  padding: 24,
  maxWidth: 1400,
  margin: '0 auto',
};

const header: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: 24,
};

const filterGroup: React.CSSProperties = {
  display: 'flex',
  gap: 8,
};

const filterButton: React.CSSProperties = {
  padding: '6px 12px',
  border: '1px solid #d1d5db',
  borderRadius: 6,
  background: 'white',
  cursor: 'pointer',
  fontSize: 13,
  fontWeight: 500,
};

const activeFilterButton: React.CSSProperties = {
  background: '#3b82f6',
  color: 'white',
  borderColor: '#3b82f6',
};

const tableContainer: React.CSSProperties = {
  background: 'white',
  borderRadius: 8,
  overflow: 'hidden',
  border: '1px solid #e5e7eb',
};

const table: React.CSSProperties = {
  width: '100%',
  borderCollapse: 'collapse',
};

const th: React.CSSProperties = {
  padding: '12px 16px',
  textAlign: 'left',
  fontSize: 13,
  fontWeight: 600,
  color: '#374151',
  background: '#f9fafb',
  borderBottom: '1px solid #e5e7eb',
};

const td: React.CSSProperties = {
  padding: '12px 16px',
  fontSize: 14,
  color: '#111827',
  borderBottom: '1px solid #f3f4f6',
};

const statusBadge: React.CSSProperties = {
  padding: '4px 8px',
  borderRadius: 4,
  fontSize: 12,
  fontWeight: 500,
  textTransform: 'uppercase',
};

const actionButtons: React.CSSProperties = {
  display: 'flex',
  gap: 8,
};

const actionButton: React.CSSProperties = {
  padding: '6px',
  border: 'none',
  borderRadius: 6,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};

const approveButton: React.CSSProperties = {
  background: '#d1fae5',
  color: '#10b981',
};

const denyButton: React.CSSProperties = {
  background: '#fee2e2',
  color: '#ef4444',
};

const deleteButton: React.CSSProperties = {
  background: '#fee2e2',
  color: '#991b1b',
};

const viewButton: React.CSSProperties = {
  background: '#dbeafe',
  color: '#2563eb',
};

const loadingStyle: React.CSSProperties = {
  padding: 40,
  textAlign: 'center',
  color: '#6b7280',
};

const emptyStyle: React.CSSProperties = {
  padding: 40,
  textAlign: 'center',
  color: '#6b7280',
  background: 'white',
  borderRadius: 8,
  border: '1px solid #e5e7eb',
};

const modalOverlay: React.CSSProperties = {
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  background: 'rgba(0, 0, 0, 0.5)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 1000,
};

const modal: React.CSSProperties = {
  background: 'white',
  borderRadius: 12,
  width: '90%',
  maxWidth: 600,
  maxHeight: '90vh',
  overflow: 'auto',
  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
};

const modalHeader: React.CSSProperties = {
  padding: '20px 24px',
  borderBottom: '1px solid #e5e7eb',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
};

const closeButton: React.CSSProperties = {
  background: 'none',
  border: 'none',
  fontSize: 24,
  cursor: 'pointer',
  color: '#6b7280',
  padding: 0,
  width: 32,
  height: 32,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};

const modalBody: React.CSSProperties = {
  padding: '24px',
};

const detailRow: React.CSSProperties = {
  marginBottom: 16,
};

const modalActions: React.CSSProperties = {
  display: 'flex',
  gap: 12,
  marginTop: 24,
};

const modalButton: React.CSSProperties = {
  padding: '10px 20px',
  border: 'none',
  borderRadius: 8,
  cursor: 'pointer',
  fontSize: 14,
  fontWeight: 500,
  display: 'flex',
  alignItems: 'center',
};

