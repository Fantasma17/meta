import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import Layout from '../../components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { toast } from 'sonner';
import { Send, Video, VideoOff, Loader2 } from 'lucide-react';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

const PatientChat = () => {
  const { getAuthHeader } = useAuth();
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [currentEmotion, setCurrentEmotion] = useState({ emotion: 'neutral', confidence: 0 });
  const messagesEndRef = useRef(null);
  const videoRef = useRef(null);

  useEffect(() => {
    fetchChatHistory();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchChatHistory = async () => {
    try {
      const headers = getAuthHeader();
      const response = await axios.get(`${API_URL}/chat/history`, { headers });
      setMessages(response.data);
    } catch (error) {
      console.error('Error fetching chat history:', error);
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;

    const userMessage = inputMessage;
    setInputMessage('');
    setLoading(true);

    // Add user message to UI immediately
    setMessages(prev => [...prev, {
      role: 'user',
      content: userMessage,
      timestamp: new Date().toISOString()
    }]);

    try {
      const headers = getAuthHeader();
      const response = await axios.post(
        `${API_URL}/chat`,
        { message: userMessage },
        { headers }
      );

      // Add assistant response
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: response.data.response,
        timestamp: new Date().toISOString()
      }]);
    } catch (error) {
      toast.error('Error al enviar el mensaje');
      console.error('Chat error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const toggleCamera = async () => {
    if (!cameraActive) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setCameraActive(true);
        toast.success('Cámara activada');
        // Simulate emotion detection
        simulateEmotionDetection();
      } catch (error) {
        toast.error('No se pudo acceder a la cámara');
        console.error('Camera error:', error);
      }
    } else {
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = videoRef.current.srcObject.getTracks();
        tracks.forEach(track => track.stop());
        videoRef.current.srcObject = null;
      }
      setCameraActive(false);
      toast.info('Cámara desactivada');
    }
  };

  const simulateEmotionDetection = () => {
    // Simulate emotion detection every 5 seconds
    const emotions = ['neutral', 'happy', 'sad', 'surprised', 'calm'];
    const interval = setInterval(() => {
      const randomEmotion = emotions[Math.floor(Math.random() * emotions.length)];
      const confidence = (Math.random() * 30 + 70).toFixed(2);
      setCurrentEmotion({ emotion: randomEmotion, confidence: parseFloat(confidence) });
      
      // Save emotion to backend
      saveEmotion(randomEmotion, parseFloat(confidence));
    }, 5000);

    return () => clearInterval(interval);
  };

  const saveEmotion = async (emotion, confidence) => {
    try {
      const headers = getAuthHeader();
      await axios.post(
        `${API_URL}/emotions`,
        {
          emotion,
          confidence,
          expressions: {
            [emotion]: confidence,
            'neutral': 100 - confidence
          }
        },
        { headers }
      );
    } catch (error) {
      console.error('Error saving emotion:', error);
    }
  };

  return (
    <Layout>
      <div className="flex h-full" data-testid="chat-page">
        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col p-6">
          <div className="mb-4">
            <h1 className="text-4xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              Chat Terapéutico
            </h1>
            <p className="text-gray-600">Conversa con nuestro asistente de IA</p>
          </div>

          {/* Messages Container */}
          <Card className="flex-1 glass-card flex flex-col">
            <CardContent className="flex-1 overflow-y-auto p-6 space-y-4" data-testid="messages-container">
              {messages.length === 0 ? (
                <div className="flex items-center justify-center h-full text-gray-500">
                  <p>Comienza la conversación...</p>
                </div>
              ) : (
                messages.map((message, index) => (
                  <div
                    key={index}
                    className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    data-testid={`message-${message.role}`}
                  >
                    <div
                      className={`max-w-[70%] rounded-2xl px-4 py-3 ${
                        message.role === 'user'
                          ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white'
                          : 'bg-gray-100 text-gray-900'
                      }`}
                    >
                      <p className="text-sm">{message.content}</p>
                    </div>
                  </div>
                ))
              )}
              {loading && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 rounded-2xl px-4 py-3">
                    <Loader2 className="h-5 w-5 animate-spin text-gray-600" />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </CardContent>

            {/* Input Area */}
            <div className="p-4 border-t border-gray-200">
              <div className="flex space-x-2">
                <Input
                  placeholder="Escribe tu mensaje aquí..."
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  disabled={loading}
                  className="flex-1"
                  data-testid="message-input"
                />
                <Button
                  onClick={handleSendMessage}
                  disabled={loading || !inputMessage.trim()}
                  className="bg-blue-500 hover:bg-blue-600"
                  data-testid="send-button"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        </div>

        {/* Facial Recognition Sidebar */}
        <div className="w-80 p-6 pl-0 space-y-4" data-testid="facial-recognition-sidebar">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="text-lg">Reconocimiento Facial</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Video Feed */}
              <div className="relative aspect-video bg-gray-900 rounded-lg overflow-hidden">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                  data-testid="camera-feed"
                />
                {!cameraActive && (
                  <div className="absolute inset-0 flex items-center justify-center text-white">
                    <p className="text-sm">Cámara desactivada</p>
                  </div>
                )}
              </div>

              {/* Camera Control */}
              <Button
                onClick={toggleCamera}
                variant={cameraActive ? 'destructive' : 'default'}
                className="w-full"
                data-testid="toggle-camera-button"
              >
                {cameraActive ? (
                  <>
                    <VideoOff className="h-4 w-4 mr-2" />
                    Desactivar
                  </>
                ) : (
                  <>
                    <Video className="h-4 w-4 mr-2" />
                    Activar Cámara
                  </>
                )}
              </Button>

              {/* Emotion Analysis */}
              {cameraActive && (
                <div className="space-y-2">
                  <h4 className="font-semibold text-sm">Análisis Emocional</h4>
                  <div className="bg-blue-50 rounded-lg p-3 space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Estado:</span>
                      <span className="font-medium capitalize" data-testid="emotion-state">
                        {currentEmotion.emotion}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Confianza:</span>
                      <span className="font-medium" data-testid="emotion-confidence">
                        {currentEmotion.confidence}%
                      </span>
                    </div>
                  </div>
                  <div className="text-xs text-gray-500">
                    <p>Sesión Activa</p>
                    <p>Mensajes: {messages.length}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
};

export default PatientChat;
