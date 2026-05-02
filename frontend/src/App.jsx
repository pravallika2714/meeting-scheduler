import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import MeetingsPage from './pages/MeetingsPage';
import MeetingFormPage from './pages/MeetingFormPage';
import MeetingDetailPage from './pages/MeetingDetailPage';
import useReminders from './hooks/useReminders';
import { getMeetings } from './services/meetingService';
import { requestNotificationPermission } from './hooks/useReminders';

const NavbarWrapper = () => {
  const { user } = useAuth();
  return user ? <Navbar /> : null;
};

/** Loads meetings + runs background reminder checker when user is logged in */
const ReminderWatcher = () => {
  const { user } = useAuth();
  const [meetings, setMeetings] = useState([]);

  useEffect(() => {
    if (!user) { setMeetings([]); return; }

    // Silently request notification permission as soon as user logs in
    // so that auto-reminders can fire as browser notifications
    requestNotificationPermission().catch(() => {});

    getMeetings()
      .then((res) => setMeetings(res.data.meetings || []))
      .catch(() => {});
  }, [user]);

  useReminders(meetings);
  return null;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <NavbarWrapper />
        <ReminderWatcher />
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Protected Routes */}
          <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/meetings" element={<ProtectedRoute><MeetingsPage /></ProtectedRoute>} />
          <Route path="/meetings/create" element={<ProtectedRoute><MeetingFormPage /></ProtectedRoute>} />
          <Route path="/meetings/:id" element={<ProtectedRoute><MeetingDetailPage /></ProtectedRoute>} />
          <Route path="/meetings/:id/edit" element={<ProtectedRoute><MeetingFormPage /></ProtectedRoute>} />

          {/* Redirects */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>

        <ToastContainer
          position="top-right"
          autoClose={3500}
          hideProgressBar={false}
          newestOnTop
          closeOnClick
          pauseOnHover
          draggable
          limit={4}
          theme="dark"
          className="toast-container-custom"
          toastClassName="toast-custom"
        />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
