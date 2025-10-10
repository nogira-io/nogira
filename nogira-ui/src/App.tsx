import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout/Layout';
import Home from './pages/Home';
import MyWork from './pages/MyWork';
import Dashboard from './pages/Dashboard';
import WorkspacePicker from './pages/WorkspacePicker';
import Board from './pages/Board';
import Report from './pages/Report';
import Settings from './pages/Settings';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<Layout />}>
        <Route path="/" element={<Navigate to="/home" replace />} />
        <Route path="/home" element={<Home />} />
        <Route path="/home/my-work" element={<MyWork />} />
        <Route path="/home/dashboard" element={<Dashboard />} />
        <Route path="/workspaces" element={<WorkspacePicker />} />
        <Route path="/workspaces/:id/board" element={<Board />} />
        <Route path="/workspaces/:id/report" element={<Report />} />
        <Route path="/workspaces/:id/settings" element={<Settings />} />
      </Route>
    </Routes>
  );
}


