import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';
import Login from './pages/Login';
import PatientDashboard from './pages/patient/Dashboard';
import PatientQuestionnaire from './pages/patient/Questionnaire';
import PatientChat from './pages/patient/Chat';
import PatientEmotions from './pages/patient/Emotions';
import PsychologistDashboard from './pages/psychologist/Dashboard';
import PsychologistPatients from './pages/psychologist/Patients';
import PsychologistPatientDetail from './pages/psychologist/PatientDetail';
import AdminDashboard from './pages/admin/Dashboard';
import AdminCreatePsychologist from './pages/admin/CreatePsychologist';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Toaster } from './components/ui/sonner';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Cargando...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          
          {/* Patient Routes */}
          <Route path="/patient/dashboard" element={
            <ProtectedRoute allowedRoles={['patient']}>
              <PatientDashboard />
            </ProtectedRoute>
          } />
          <Route path="/patient/questionnaire" element={
            <ProtectedRoute allowedRoles={['patient']}>
              <PatientQuestionnaire />
            </ProtectedRoute>
          } />
          <Route path="/patient/chat" element={
            <ProtectedRoute allowedRoles={['patient']}>
              <PatientChat />
            </ProtectedRoute>
          } />
          <Route path="/patient/emotions" element={
            <ProtectedRoute allowedRoles={['patient']}>
              <PatientEmotions />
            </ProtectedRoute>
          } />
          
          {/* Psychologist Routes */}
          <Route path="/psychologist/dashboard" element={
            <ProtectedRoute allowedRoles={['psychologist']}>
              <PsychologistDashboard />
            </ProtectedRoute>
          } />
          <Route path="/psychologist/patients" element={
            <ProtectedRoute allowedRoles={['psychologist']}>
              <PsychologistPatients />
            </ProtectedRoute>
          } />
          <Route path="/psychologist/patients/:patientId" element={
            <ProtectedRoute allowedRoles={['psychologist']}>
              <PsychologistPatientDetail />
            </ProtectedRoute>
          } />
          
          {/* Admin Routes */}
          <Route path="/admin/dashboard" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          } />
          <Route path="/admin/create-psychologist" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminCreatePsychologist />
            </ProtectedRoute>
          } />
          
          <Route path="/" element={<Navigate to="/login" replace />} />
        </Routes>
        <Toaster position="top-center" richColors />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
