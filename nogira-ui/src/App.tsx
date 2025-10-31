import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout/Layout';
import SettingsLayout from './components/Layout/SettingsLayout';
import Home from './pages/Home';
import MyWork from './pages/MyWork';
import Workspaces from './pages/Workspaces';
import Dashboards from './pages/Dashboards';
import Favorites from './pages/Favorites';
import Filters from './pages/Filters';
import WorkspacePicker from './pages/WorkspacePicker';
import ActivityList from './pages/ActivityList';
import KanbanBoard from './pages/KanbanBoard';
import Browse from './pages/Browse';
import Report from './pages/Report';
import Settings from './pages/Settings';
import ManageWorkspaces from './pages/ManageWorkspaces';
import WorkspaceSettings from './pages/WorkspaceSettings';
import SystemSettings from './pages/SystemSettings';
import ManageUsers from './pages/ManageUsers';
import ManageApps from './pages/ManageApps';
import ManageAccount from './pages/ManageAccount';
import ActivityTypes from './pages/ActivityTypes';
import ActivityTypeSchemes from './pages/ActivityTypeSchemes';
import SchemeBuilderLevels from './pages/SchemeBuilderLevels';
import ActivityFlows from './pages/ActivityFlows';
import FlowEditor from './pages/FlowEditor';
import ActivityFlowSchemes from './pages/ActivityFlowSchemes';
import FlowSchemeBuilder from './pages/FlowSchemeBuilder';
import ActivityFields from './pages/ActivityFields';
import ActivityFieldSchemes from './pages/ActivityFieldSchemes';
import FieldSchemeBuilder from './pages/FieldSchemeBuilder';
import ActivityScreens from './pages/ActivityScreens';
import ScreenEditor from './pages/ScreenEditor';
import ScreenSchemes from './pages/ScreenSchemes';
import ScreenSchemeBuilder from './pages/ScreenSchemeBuilder';
import ActivityScreenSchemes from './pages/ActivityScreenSchemes';
import NotificationTemplates from './pages/NotificationTemplates';
import NotificationSchemes from './pages/NotificationSchemes';
import ActivityStatuses from './pages/ActivityStatuses';
import PermissionSchemes from './pages/PermissionSchemes';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import AccessRequest from './pages/auth/AccessRequest';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import Activate from './pages/auth/Activate';
import Forbidden from './pages/Forbidden';
import AccessRequests from './pages/AccessRequests';
import PrivateRoute from './components/PrivateRoute';
import AdminRoute from './components/AdminRoute';
import RootRedirect from './components/RootRedirect';

export default function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/access-request" element={<AccessRequest />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />
      <Route path="/activate/:token" element={<Activate />} />
      <Route path="/forbidden" element={<Forbidden />} />
      
      {/* Protected routes (any authenticated user) */}
      <Route element={<PrivateRoute />}>
        <Route path="/" element={<RootRedirect />} />
        <Route element={<Layout />}>
        <Route path="/browse/:key" element={<Browse />} />
        <Route path="/home" element={<Home />} />
        <Route path="/home/my-work" element={<MyWork />} />
        <Route path="/home/workspaces" element={<Workspaces />} />
        <Route path="/home/dashboards" element={<Dashboards />} />
        <Route path="/home/favorites" element={<Favorites />} />
        <Route path="/home/filters" element={<Filters />} />
        <Route path="/workspaces" element={<WorkspacePicker />} />
        <Route path="/workspaces/:workspaceId/activities" element={<ActivityList />} />
        <Route path="/workspaces/:workspaceId/boards/:boardId" element={<KanbanBoard />} />
        <Route path="/workspaces/:id/report" element={<Report />} />
        <Route path="/workspaces/:id/settings" element={<WorkspaceSettings />} />
        <Route path="/settings/workspaces" element={<ManageWorkspaces />} />
        <Route path="/account" element={<ManageAccount />} />
        </Route>
      </Route>
      
      {/* Admin-only routes (System Admin) */}
      <Route element={<AdminRoute />}>
        <Route element={<SettingsLayout />}>
        <Route path="/settings/system" element={<SystemSettings />} />
        <Route path="/settings/users" element={<ManageUsers />} />
        <Route path="/settings/access-requests" element={<AccessRequests />} />
        <Route path="/settings/apps" element={<ManageApps />} />
        <Route path="/settings/activity-types" element={<ActivityTypes />} />
        <Route path="/settings/activity-schemes" element={<ActivityTypeSchemes />} />
        <Route path="/settings/activity-schemes/new" element={<SchemeBuilderLevels />} />
        <Route path="/settings/activity-schemes/:id" element={<SchemeBuilderLevels />} />
        <Route path="/settings/activity-flows" element={<ActivityFlows />} />
        <Route path="/settings/activity-flow-schemes" element={<ActivityFlowSchemes />} />
        <Route path="/settings/activity-fields" element={<ActivityFields />} />
        <Route path="/settings/activity-field-schemes" element={<ActivityFieldSchemes />} />
        <Route path="/settings/activity-field-schemes/:id" element={<FieldSchemeBuilder />} />
        <Route path="/settings/activity-screens" element={<ActivityScreens />} />
        <Route path="/settings/activity-screens/:id" element={<ScreenEditor />} />
        <Route path="/settings/activity-screen-schemes" element={<ScreenSchemes />} />
        <Route path="/settings/activity-screen-schemes/new" element={<ScreenSchemeBuilder />} />
        <Route path="/settings/activity-screen-schemes/:id" element={<ScreenSchemeBuilder />} />
        <Route path="/settings/notification-templates" element={<NotificationTemplates />} />
        <Route path="/settings/notification-schemes" element={<NotificationSchemes />} />
        <Route path="/settings/activity-statuses" element={<ActivityStatuses />} />
        <Route path="/settings/activity-flows" element={<ActivityFlows />} />
        <Route path="/settings/activity-flows/:id" element={<FlowEditor />} />
        <Route path="/settings/activity-flow-schemes" element={<ActivityFlowSchemes />} />
        <Route path="/settings/activity-flow-schemes/:id" element={<FlowSchemeBuilder />} />
        <Route path="/settings/permission-schemes" element={<PermissionSchemes />} />
        </Route>
      </Route>
    </Routes>
  );
}


