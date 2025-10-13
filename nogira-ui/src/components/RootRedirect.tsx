import { Navigate } from 'react-router-dom';

export default function RootRedirect() {
  const token = localStorage.getItem('token');
  
  // If logged in -> /home, else -> /login
  if (token) {
    return <Navigate to="/home" replace />;
  }
  
  return <Navigate to="/login" replace />;
}

