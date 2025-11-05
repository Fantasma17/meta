import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import Layout from '../../components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Smile, Frown, Meh, Sparkles } from 'lucide-react';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

const PatientEmotions = () => {
  const { getAuthHeader } = useAuth();
  const [emotions, setEmotions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEmotions();
  }, []);

  const fetchEmotions = async () => {
    try {
      const headers = getAuthHeader();
      const response = await axios.get(`${API_URL}/emotions`, { headers });
      setEmotions(response.data);
    } catch (error) {
      console.error('Error fetching emotions:', error);
    } finally {
      setLoading(false);
    }
  };

  const getEmotionIcon = (emotion) => {
    switch (emotion.toLowerCase()) {
      case 'happy':
        return <Smile className="h-6 w-6 text-green-500" />;
      case 'sad':
        return <Frown className="h-6 w-6 text-blue-500" />;
      case 'neutral':
        return <Meh className="h-6 w-6 text-gray-500" />;
      default:
        return <Sparkles className="h-6 w-6 text-purple-500" />;
    }
  };

  const getEmotionStats = () => {
    const stats = {};
    emotions.forEach(e => {
      stats[e.emotion] = (stats[e.emotion] || 0) + 1;
    });
    return stats;
  };

  const stats = getEmotionStats();
  const mostFrequentEmotion = Object.keys(stats).reduce((a, b) => stats[a] > stats[b] ? a : b, 'neutral');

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
      <div className="p-6 space-y-6" data-testid="emotions-page">
        <div>
          <h1 className="text-4xl font-bold mb-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            Mis Emociones
          </h1>
          <p className="text-gray-600">Análisis de tus expresiones emocionales detectadas</p>
        </div>

        {emotions.length === 0 ? (
          <Card className="glass-card">
            <CardContent className="p-12 text-center">
              <Sparkles className="h-16 w-16 mx-auto mb-4 text-gray-400" />
              <h3 className="text-xl font-semibold mb-2">Aún no hay datos emocionales</h3>
              <p className="text-gray-600">
                Activa la cámara durante una sesión de chat para comenzar a recopilar datos emocionales.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-lg">Total de Registros</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-4xl font-bold">{emotions.length}</p>
                </CardContent>
              </Card>

              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-lg">Emoción Más Frecuente</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center space-x-3">
                    {getEmotionIcon(mostFrequentEmotion)}
                    <p className="text-2xl font-bold capitalize">{mostFrequentEmotion}</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-lg">Confianza Promedio</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-4xl font-bold">
                    {(emotions.reduce((acc, e) => acc + e.confidence, 0) / emotions.length).toFixed(1)}%
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Emotion Distribution */}
            <Card className="glass-card">
              <CardHeader>
                <CardTitle>Distribución de Emociones</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {Object.entries(stats).map(([emotion, count]) => (
                    <div key={emotion} className="space-y-2">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center space-x-2">
                          {getEmotionIcon(emotion)}
                          <span className="font-medium capitalize">{emotion}</span>
                        </div>
                        <span className="text-sm text-gray-600">
                          {count} veces ({((count / emotions.length) * 100).toFixed(1)}%)
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-gradient-to-r from-blue-500 to-purple-600 h-2 rounded-full"
                          style={{ width: `${(count / emotions.length) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Recent Emotions */}
            <Card className="glass-card">
              <CardHeader>
                <CardTitle>Emociones Recientes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {emotions.slice(0, 10).map((emotion, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                      data-testid={`emotion-item-${index}`}
                    >
                      <div className="flex items-center space-x-3">
                        {getEmotionIcon(emotion.emotion)}
                        <div>
                          <p className="font-medium capitalize">{emotion.emotion}</p>
                          <p className="text-xs text-gray-500">
                            {new Date(emotion.timestamp).toLocaleString('es-ES')}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium">{emotion.confidence}%</p>
                        <p className="text-xs text-gray-500">confianza</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </Layout>
  );
};

export default PatientEmotions;
