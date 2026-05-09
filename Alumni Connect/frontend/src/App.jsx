import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import AlumniDirectory from './pages/AlumniDirectory';
import Events from './pages/Events';
import Mentorship from './pages/Mentorship';
import Chat from './pages/Chat';
import Donations from './pages/Donations';
import Profile from './pages/Profile';
import Community from './pages/Community';
import Notifications from './pages/Notifications';
import EventDetails from './pages/EventDetails';
import AdminDashboard from './pages/AdminDashboard';
import Landing from './pages/Landing';
import FAQs from './pages/FAQs';
import TeacherChat from './pages/TeacherChat';
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  const [token, setToken] = useState(localStorage.getItem('alumni_connect_token'));
  const role = localStorage.getItem('alumni_connect_user_role');
  const [theme, setTheme] = useState(localStorage.getItem('alumni_connect_theme') || 'dark');
  const location = useLocation();

  useEffect(() => {
    setToken(localStorage.getItem('alumni_connect_token'));
  }, [location]);

  useEffect(() => {
    document.body.classList.toggle('light', theme === 'light');
    document.body.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('alumni_connect_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'));
  };

  return (
    <div className="app-shell">
      <Navbar theme={theme} toggleTheme={toggleTheme} />
      <div className="route-container" style={{ padding: location.pathname === '/' ? '0' : '32px 0 64px' }}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/dashboard" element={token ? <Dashboard /> : <Navigate to="/login" />} />
          <Route
            path="/alumni"
            element={
              token && role !== 'student' ? <AlumniDirectory /> : <Navigate to={token ? '/dashboard' : '/login'} />
            }
          />
          <Route
            path="/events"
            element={
              token && role !== 'student' ? <Events /> : <Navigate to={token ? '/dashboard' : '/login'} />
            }
          />
          <Route
            path="/events/:eventId"
            element={
              token && role !== 'student' ? <EventDetails /> : <Navigate to={token ? '/dashboard' : '/login'} />
            }
          />
          <Route path="/mentorship" element={token ? <Mentorship /> : <Navigate to="/login" />} />
          <Route path="/chat" element={token ? <Chat /> : <Navigate to="/login" />} />
          <Route path="/donations" element={token ? <Donations /> : <Navigate to="/login" />} />
          <Route path="/profile" element={token ? <Profile /> : <Navigate to="/login" />} />
          <Route path="/community" element={token ? <Community /> : <Navigate to="/login" />} />
          <Route path="/notifications" element={token ? <Notifications /> : <Navigate to="/login" />} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRoles={[ 'admin' ]}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/teacher"
            element={
              <ProtectedRoute requiredRoles={[ 'teacher' ]}>
                <TeacherChat />
              </ProtectedRoute>
            }
          />
          <Route path="/faqs" element={token ? <FAQs /> : <Navigate to="/login" />} />
        </Routes>
      </div>
    </div>
  );
}

export default App;
