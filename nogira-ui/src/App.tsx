import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout/Layout';
import Home from './pages/Home';
import MyWork from './pages/MyWork';
import Dashboards from './pages/Dashboards';
import Favorites from './pages/Favorites';
import Filters from './pages/Filters';
import WorkspacePicker from './pages/WorkspacePicker';
import Board from './pages/Board';
import Report from './pages/Report';
import Settings from './pages/Settings';
import ManageWorkspaces from './pages/ManageWorkspaces';
import SystemSettings from './pages/SystemSettings';
import ManageUsers from './pages/ManageUsers';
import ManageApps from './pages/ManageApps';
import ManageAccount from './pages/ManageAccount';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Activate from './pages/auth/Activate';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/activate/:token" element={<Activate />} />
      <Route element={<Layout />}>
        <Route path="/" element={<Navigate to="/home" replace />} />
        <Route path="/home" element={<Home />} />
        <Route path="/home/my-work" element={<MyWork />} />
        <Route path="/home/dashboards" element={<Dashboards />} />
        <Route path="/home/favorites" element={<Favorites />} />
        <Route path="/home/filters" element={<Filters />} />
        <Route path="/workspaces" element={<WorkspacePicker />} />
        <Route path="/workspaces/:id/board" element={<Board />} />
        <Route path="/workspaces/:id/report" element={<Report />} />
        <Route path="/workspaces/:id/settings" element={<Settings />} />
        <Route path="/settings/workspaces" element={<ManageWorkspaces />} />
        <Route path="/settings/system" element={<SystemSettings />} />
        <Route path="/settings/users" element={<ManageUsers />} />
        <Route path="/settings/apps" element={<ManageApps />} />
        <Route path="/account" element={<ManageAccount />} />
      </Route>
    </Routes>
  );
}


