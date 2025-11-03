import { useEffect, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';

export default function AdminRoute() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkAdminStatus();
  }, []);

  const checkAdminStatus = async () => {
    const token = localStorage.getItem('token');
    
    if (!token) {
      setIsAdmin(false);
      setIsLoading(false);
      return;
    }

    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const response = await fetch(`${base}/api/auth/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const user = await response.json();
        const isSystemAdmin = user.globalRole === 'SYSTEM_ADMIN';
        const isAdmin = user.globalRole === 'ADMIN';
        setIsAdmin(isSystemAdmin || isAdmin);
        
        if (!isSystemAdmin && !isAdmin) {
          console.log('Access denied: User is not an Administrator');
        }
      } else {
        localStorage.removeItem('token');
        sessionStorage.removeItem('currentUser');
        setIsAdmin(false);
      }
    } catch (error) {
      console.error('Admin check failed:', error);
      setIsAdmin(false);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <div style={{ color: '#667085' }}>Checking permissions...</div>
      </div>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/forbidden" replace />;
  }

  return <Outlet />;
}

