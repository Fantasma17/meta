import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { useParams } from 'react-router-dom';
import Layout from '../../components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Badge } from '../../components/ui/badge';
import { User, FileText, MessageCircle, Heart } from 'lucide-react';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

const PsychologistPatientDetail = () => {
  const { patientId } = useParams();
  const { getAuthHeader } = useAuth();
  const [patient, setPatient] = useState(null);
  const [questionnaire, setQuestionnaire] = useState(null);
  const [chatHistory, setChatHistory] = useState([]);
  const [emotions, setEmotions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPatientData();
  }, [patientId]);

  const fetchPatientData = async () => {
    try {
      const headers = getAuthHeader();
      
      // Get patient summary
      const patientResponse = await axios.get(`${API_URL}/patients/${patientId}`, { headers });
      setPatient(patientResponse.data);
      
      // Get questionnaire
      try {
        const qResponse = await axios.get(`${API_URL}/questionnaire/${patientId}`, { headers });
        setQuestionnaire(qResponse.data);
      } catch (error) {
        // Questionnaire not completed
      }
      
      // Get chat history
      try {
        const chatResponse = await axios.get(`${API_URL}/chat/history/${patientId}`, { headers });
        setChatHistory(chatResponse.data);
      } catch (error) {
        // No chat history
      }
      
      // Get emotions
      try {
        const emotionsResponse = await axios.get(`${API_URL}/emotions/${patientId}`, { headers });
        setEmotions(emotionsResponse.data);
      } catch (error) {
        // No emotions
      }
      
    } catch (error) {
      console.error('Error fetching patient data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-full">
          <p>Cargando datos del paciente...</p>
        </div>
      </Layout>
    );
  }

  if (!patient) {
    return (
      <Layout>
        <div className="p-6">
          <Card className="glass-card">
            <CardContent className="p-12 text-center">
              <p>Paciente no encontrado</p>
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="p-6 space-y-6" data-testid="patient-detail-page">
        {/* Patient Header */}
        <Card className="glass-card">
          <CardContent className="pt-6">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-semibold text-2xl">
                {patient.user.name.charAt(0)}
              </div>
              <div className="flex-1">
                <h1 className="text-3xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                  {patient.user.name}
                </h1>
                <p className="text-gray-600">{patient.user.email}</p>
              </div>
              <Badge variant={questionnaire?.completed ? 'success' : 'secondary'} className="text-sm">
                {questionnaire?.completed ? 'Cuestionario Completado' : 'Cuestionario Pendiente'}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="glass-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Mensajes de Chat</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{chatHistory.length}</p>
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Emociones Registradas</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{emotions.length}</p>
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Sesiones de Chat</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{Math.floor(chatHistory.length / 2)}</p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs with Data */}
        <Tabs defaultValue="questionnaire" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="questionnaire" data-testid="tab-questionnaire">
              <FileText className="h-4 w-4 mr-2" />
              Cuestionario
            </TabsTrigger>
            <TabsTrigger value="chat" data-testid="tab-chat">
              <MessageCircle className="h-4 w-4 mr-2" />
              Historial de Chat
            </TabsTrigger>
            <TabsTrigger value="emotions" data-testid="tab-emotions">
              <Heart className="h-4 w-4 mr-2" />
              Emociones
            </TabsTrigger>
          </TabsList>

          <TabsContent value="questionnaire">
            <Card className="glass-card">
              <CardHeader>
                <CardTitle>Respuestas del Cuestionario</CardTitle>
              </CardHeader>
              <CardContent>
                {questionnaire ? (
                  <div className="space-y-4">
                    {Object.entries(questionnaire.answers).map(([key, value]) => (
                      <div key={key} className="border-b border-gray-200 pb-3">
                        <p className="text-sm font-medium text-gray-600 mb-1 capitalize">
                          {key.replace(/_/g, ' ')}
                        </p>
                        <p className="text-gray-900">{value || 'No proporcionado'}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600">El paciente aún no ha completado el cuestionario.</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="chat">
            <Card className="glass-card">
              <CardHeader>
                <CardTitle>Historial de Conversaciones</CardTitle>
              </CardHeader>
              <CardContent>
                {chatHistory.length > 0 ? (
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {chatHistory.map((message, index) => (
                      <div
                        key={index}
                        className={`p-3 rounded-lg ${
                          message.role === 'user' ? 'bg-blue-50 ml-8' : 'bg-gray-50 mr-8'
                        }`}
                      >
                        <p className="text-xs text-gray-500 mb-1 capitalize">
                          {message.role === 'user' ? 'Paciente' : 'Asistente IA'}
                        </p>
                        <p className="text-sm text-gray-900">{message.content}</p>
                        <p className="text-xs text-gray-400 mt-1">
                          {new Date(message.timestamp).toLocaleString('es-ES')}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600">No hay historial de chat disponible.</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="emotions">
            <Card className="glass-card">
              <CardHeader>
                <CardTitle>Análisis Emocional</CardTitle>
              </CardHeader>
              <CardContent>
                {emotions.length > 0 ? (
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {emotions.map((emotion, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-medium capitalize">{emotion.emotion}</p>
                          <p className="text-xs text-gray-500">
                            {new Date(emotion.timestamp).toLocaleString('es-ES')}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium">{emotion.confidence}%</p>
                          <p className="text-xs text-gray-500">confianza</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600">No hay datos emocionales disponibles.</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
};

export default PsychologistPatientDetail;
