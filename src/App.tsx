/**
 * Main Application Component
 * Handles routing configuration
 */

import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { ClientHome, AdminEntry, Bookings } from './pages'
import AdminDashboard from './components/AdminDashboard/AdminDashboard'
import Login from './components/Login/Login'

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/client" replace />} />
        <Route path="/client" element={<ClientHome />} />
        <Route path="/admin-entry" element={<AdminEntry />} />
        <Route path="/bookings" element={<Bookings />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/login" element={<Login />} />
      </Routes>
    </Router>
  )
}

export default App
