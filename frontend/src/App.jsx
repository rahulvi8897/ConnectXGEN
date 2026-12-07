import { Route, Routes } from 'react-router-dom'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

import ProtectedRoute from './routes/ProtectedRoute'
import GuestRoute from './routes/GuestRoute'
import AuthLayout from './layouts/AuthLayout'
import AppLayout from './layouts/AppLayout'

import SplashPage from './pages/SplashPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import ChatsPage from './pages/ChatsPage'
import StatusPage from './pages/StatusPage'
import CallsPage from './pages/CallsPage'
import CreateGroupPage from './pages/CreateGroupPage'
import GroupInfoPage from './pages/GroupInfoPage'
import ContactsPage from './pages/ContactsPage'
import ContactInfoPage from './pages/ContactInfoPage'
import BlockedUsersPage from './pages/BlockedUsersPage'
import NotificationsPage from './pages/NotificationsPage'
import ProfilePage from './pages/ProfilePage'
import EditProfilePage from './pages/EditProfilePage'
import SettingsPage from './pages/SettingsPage'
import ChangePasswordPage from './pages/ChangePasswordPage'
import MediaGalleryPage from './pages/MediaGalleryPage'
import StarredMessagesPage from './pages/StarredMessagesPage'
import AdminPage from './pages/AdminPage'
import NotFoundPage from './pages/NotFoundPage'

function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<SplashPage />} />

        <Route element={<GuestRoute />}>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/chats" element={<ChatsPage />} />
            <Route path="/chats/:conversationId" element={<ChatsPage />} />
            <Route path="/status" element={<StatusPage />} />
            <Route path="/calls" element={<CallsPage />} />
            <Route path="/groups/new" element={<CreateGroupPage />} />
            <Route path="/groups/:groupId/info" element={<GroupInfoPage />} />
            <Route path="/contacts" element={<ContactsPage />} />
            <Route path="/contacts/:contactId" element={<ContactInfoPage />} />
            <Route path="/blocked" element={<BlockedUsersPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/profile/edit" element={<EditProfilePage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/settings/change-password" element={<ChangePasswordPage />} />
            <Route path="/media/:conversationId" element={<MediaGalleryPage />} />
            <Route path="/starred" element={<StarredMessagesPage />} />
            <Route path="/admin" element={<AdminPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <ToastContainer position="top-right" autoClose={3000} newestOnTop theme="colored" />
    </>
  )
}

export default App
