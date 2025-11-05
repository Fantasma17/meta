import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Progress } from '../../components/ui/progress';
import { ClipboardCheck, MessageCircle, Heart, TrendingUp } from 'lucide-react';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

const PatientDashboard = () => {
  const { getAuthHeader } = useAuth();
  const navigate = useNavigate();
  const [questionnaire, setQuestionnaire] = useState(null);
  const [messageCount, setMessageCount] = useState(0);
  const [emotionCount, setEmotionCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const headers = getAuthHeader();
      
      // Try to get questionnaire
      try {
        const qResponse = await axios.get(`${API_URL}/questionnaire`, { headers });
        setQuestionnaire(qResponse.data);
      } catch (error) {
        // Questionnaire not completed yet
      }
      
      // Get chat history count
      try {
        const chatResponse = await axios.get(`${API_URL}/chat/history`, { headers });
        setMessageCount(chatResponse.data.length);
      } catch (error) {
        // No messages yet
      }
      
      // Get emotions count
      try {
        const emotionsResponse = await axios.get(`${API_URL}/emotions`, { headers });
        setEmotionCount(emotionsResponse.data.length);
      } catch (error) {
        // No emotions yet
      }
      
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-full">
          <p>Cargando...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="p-6 space-y-6" data-testid="patient-dashboard">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold mb-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            Dashboard
          </h1>
          <p className="text-gray-600">Bienvenido a tu espacio personal de bienestar emocional</p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card className="glass-card hover:shadow-xl transition-shadow" data-testid="questionnaire-card">
            <CardHeader>
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <ClipboardCheck className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <CardTitle className="text-lg">Cuestionario Inicial</CardTitle>
                  <CardDescription>
                    {questionnaire?.completed ? 'Completado' : 'Pendiente'}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {questionnaire?.completed ? (
                <div className="space-y-2">
                  <p className="text-sm text-green-600 font-medium">Cuestionario completado</p>
                  <Progress value={100} className="h-2" />
                </div>
              ) : (
                <Button
                  className="w-full bg-blue-500 hover:bg-blue-600"
                  onClick={() => navigate('/patient/questionnaire')}
                  data-testid="start-questionnaire-button"
                >
                  Comenzar
                </Button>
              )}
            </CardContent>
          </Card>

          <Card className="glass-card hover:shadow-xl transition-shadow" data-testid="chat-card">
            <CardHeader>
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <MessageCircle className="h-6 w-6 text-purple-600" />
                </div>
                <div>
                  <CardTitle className="text-lg">Chat Terapéutico</CardTitle>
                  <CardDescription>
                    {questionnaire?.completed ? 'Disponible' : 'Requiere cuestionario'}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Button
                className="w-full bg-purple-500 hover:bg-purple-600"
                onClick={() => navigate('/patient/chat')}
                disabled={!questionnaire?.completed}
                data-testid="start-chat-button"
              >
                {questionnaire?.completed ? 'Iniciar Sesión' : 'Completa el cuestionario'}
              </Button>
            </CardContent>
          </Card>

          <Card className="glass-card hover:shadow-xl transition-shadow" data-testid="emotions-card">
            <CardHeader>
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-pink-100 rounded-lg">
                  <Heart className="h-6 w-6 text-pink-600" />
                </div>
                <div>
                  <CardTitle className="text-lg">Mis Emociones</CardTitle>
                  <CardDescription>Análisis emocional</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => navigate('/patient/emotions')}
                data-testid="view-emotions-button"
              >
                Ver Análisis
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="glass-card">
            <CardHeader className="pb-3">
              <CardDescription>Progreso del Cuestionario</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{questionnaire?.completed ? '100%' : '0%'}</div>
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader className="pb-3">
              <CardDescription>Sesiones de Chat</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{Math.floor(messageCount / 2)}</div>
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader className="pb-3">
              <CardDescription>Evaluaciones Emocionales</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{emotionCount}</div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <TrendingUp className="h-5 w-5" />
              <span>Estado Emocional</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">
              {questionnaire?.completed
                ? 'Continúa utilizando el chat terapéutico para recibir apoyo personalizado.'
                : 'Completa el cuestionario inicial para comenzar tu proceso de bienestar emocional.'}
            </p>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default PatientDashboard;
