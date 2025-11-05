import React from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Users, Activity, TrendingUp } from 'lucide-react';

const PsychologistDashboard = () => {
  const navigate = useNavigate();

  return (
    <Layout>
      <div className="p-6 space-y-6" data-testid="psychologist-dashboard">
        <div>
          <h1 className="text-4xl font-bold mb-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            Dashboard del Psicólogo
          </h1>
          <p className="text-gray-600">Supervisa y gestiona tus pacientes</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="glass-card hover:shadow-xl transition-shadow cursor-pointer"
                onClick={() => navigate('/psychologist/patients')}>
            <CardHeader>
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Users className="h-8 w-8 text-blue-600" />
                </div>
                <CardTitle>Pacientes</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 text-sm mb-4">
                Visualiza la lista completa de pacientes asignados y su progreso.
              </p>
              <Button className="w-full" data-testid="view-patients-button">
                Ver Pacientes
              </Button>
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader>
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-purple-100 rounded-lg">
                  <Activity className="h-8 w-8 text-purple-600" />
                </div>
                <CardTitle>Actividad</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 text-sm">
                Monitorea la actividad reciente de tus pacientes.
              </p>
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader>
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-green-100 rounded-lg">
                  <TrendingUp className="h-8 w-8 text-green-600" />
                </div>
                <CardTitle>Estadísticas</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 text-sm">
                Revisa las estadísticas y tendencias emocionales.
              </p>
            </CardContent>
          </Card>
        </div>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle>Acceso Rápido</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">
              Desde aquí puedes acceder a la lista de pacientes para ver sus cuestionarios,
              historial de chat y análisis emocional.
            </p>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default PsychologistDashboard;
