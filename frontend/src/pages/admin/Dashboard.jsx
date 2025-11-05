import React from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { UserPlus, Users, Settings } from 'lucide-react';

const AdminDashboard = () => {
  const navigate = useNavigate();

  return (
    <Layout>
      <div className="p-6 space-y-6" data-testid="admin-dashboard">
        <div>
          <h1 className="text-4xl font-bold mb-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            Panel de Administración
          </h1>
          <p className="text-gray-600">Gestiona el sistema METAPSIS</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card className="glass-card hover:shadow-xl transition-shadow cursor-pointer"
                onClick={() => navigate('/admin/create-psychologist')}>
            <CardHeader>
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-blue-100 rounded-lg">
                  <UserPlus className="h-8 w-8 text-blue-600" />
                </div>
                <CardTitle>Crear Psicólogo</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 text-sm mb-4">
                Registra nuevos psicólogos en el sistema.
              </p>
              <Button className="w-full" data-testid="create-psychologist-button">
                Crear Nuevo
              </Button>
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader>
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-purple-100 rounded-lg">
                  <Users className="h-8 w-8 text-purple-600" />
                </div>
                <CardTitle>Usuarios</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 text-sm">
                Gestiona todos los usuarios del sistema.
              </p>
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader>
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-green-100 rounded-lg">
                  <Settings className="h-8 w-8 text-green-600" />
                </div>
                <CardTitle>Configuración</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 text-sm">
                Ajustes y configuración del sistema.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
};

export default AdminDashboard;
