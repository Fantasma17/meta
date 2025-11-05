import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '../../components/ui/radio-group';
import { Progress } from '../../components/ui/progress';
import { toast } from 'sonner';
import { ChevronLeft, ChevronRight, Check } from 'lucide-react';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

const PatientQuestionnaire = () => {
  const { getAuthHeader } = useAuth();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [answers, setAnswers] = useState({
    preferred_name: '',
    support_duration: '',
    difficulties: '',
    motivation: '',
    daily_impact: '',
    previous_experience: '',
    doubts: '',
    chatbot_gender: 'neutral',
    communication_style: 'empathetic'
  });
  const [loading, setLoading] = useState(false);

  const totalSteps = 5;
  const progress = (currentStep / totalSteps) * 100;

  useEffect(() => {
    // Check if questionnaire already completed
    const checkQuestionnaire = async () => {
      try {
        const headers = getAuthHeader();
        const response = await axios.get(`${API_URL}/questionnaire`, { headers });
        if (response.data.completed) {
          toast.info('Ya has completado el cuestionario');
          navigate('/patient/dashboard');
        } else {
          setAnswers(response.data.answers);
          setCurrentStep(5); // Go to last step if partially completed
        }
      } catch (error) {
        // Questionnaire not started
      }
    };
    checkQuestionnaire();
  }, []);

  const handleInputChange = (field, value) => {
    setAnswers(prev => ({ ...prev, [field]: value }));
  };

  const handleNext = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const headers = getAuthHeader();
      await axios.post(
        `${API_URL}/questionnaire`,
        { answers, completed: true },
        { headers }
      );
      toast.success('Cuestionario completado exitosamente!');
      navigate('/patient/dashboard');
    } catch (error) {
      toast.error('Error al guardar el cuestionario');
    } finally {
      setLoading(false);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-4">
            <div>
              <h2 className="text-2xl font-bold mb-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                Bienvenido al Cuestionario Inicial
              </h2>
              <p className="text-gray-600">
                Este cuestionario nos ayudará a personalizar tu experiencia y brindarte el mejor apoyo posible.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="preferred_name">¿Cómo te gustaría que te llamemos durante las sesiones?</Label>
              <Input
                id="preferred_name"
                placeholder="Tu nombre o apodo preferido"
                value={answers.preferred_name}
                onChange={(e) => handleInputChange('preferred_name', e.target.value)}
                data-testid="preferred-name-input"
              />
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <div>
              <h2 className="text-2xl font-bold mb-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                Necesidad de Apoyo
              </h2>
            </div>
            <div className="space-y-2">
              <Label htmlFor="support_duration">¿Cuánto tiempo llevas experimentando estas dificultades?</Label>
              <RadioGroup
                value={answers.support_duration}
                onValueChange={(value) => handleInputChange('support_duration', value)}
                data-testid="support-duration-radio"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="recent" id="recent" />
                  <Label htmlFor="recent">Recientemente (menos de 1 mes)</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="few_months" id="few_months" />
                  <Label htmlFor="few_months">Algunos meses (1-6 meses)</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="long_time" id="long_time" />
                  <Label htmlFor="long_time">Mucho tiempo (más de 6 meses)</Label>
                </div>
              </RadioGroup>
            </div>
            <div className="space-y-2">
              <Label htmlFor="difficulties">¿Qué dificultades estás experimentando?</Label>
              <Textarea
                id="difficulties"
                placeholder="Describe brevemente tus dificultades..."
                value={answers.difficulties}
                onChange={(e) => handleInputChange('difficulties', e.target.value)}
                rows={4}
                data-testid="difficulties-textarea"
              />
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-4">
            <div>
              <h2 className="text-2xl font-bold mb-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                Motivación y Experiencia
              </h2>
            </div>
            <div className="space-y-2">
              <Label htmlFor="motivation">¿Qué te motiva a buscar apoyo ahora?</Label>
              <Textarea
                id="motivation"
                placeholder="Comparte tu motivación..."
                value={answers.motivation}
                onChange={(e) => handleInputChange('motivation', e.target.value)}
                rows={3}
                data-testid="motivation-textarea"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="daily_impact">¿Cómo impactan estos sentimientos tu vida diaria?</Label>
              <Textarea
                id="daily_impact"
                placeholder="Describe el impacto en tu vida diaria..."
                value={answers.daily_impact}
                onChange={(e) => handleInputChange('daily_impact', e.target.value)}
                rows={3}
                data-testid="daily-impact-textarea"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="previous_experience">¿Has tenido experiencias previas con terapia o apoyo psicológico?</Label>
              <RadioGroup
                value={answers.previous_experience}
                onValueChange={(value) => handleInputChange('previous_experience', value)}
                data-testid="previous-experience-radio"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="yes" id="exp_yes" />
                  <Label htmlFor="exp_yes">Sí</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="no" id="exp_no" />
                  <Label htmlFor="exp_no">No</Label>
                </div>
              </RadioGroup>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-4">
            <div>
              <h2 className="text-2xl font-bold mb-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                Preferencias del Chatbot
              </h2>
            </div>
            <div className="space-y-2">
              <Label>¿Qué género prefieres para el chatbot?</Label>
              <RadioGroup
                value={answers.chatbot_gender}
                onValueChange={(value) => handleInputChange('chatbot_gender', value)}
                data-testid="chatbot-gender-radio"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="neutral" id="gender_neutral" />
                  <Label htmlFor="gender_neutral">Neutral</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="masculine" id="gender_masculine" />
                  <Label htmlFor="gender_masculine">Masculino</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="feminine" id="gender_feminine" />
                  <Label htmlFor="gender_feminine">Femenino</Label>
                </div>
              </RadioGroup>
            </div>
            <div className="space-y-2">
              <Label>Estilo de comunicación preferido</Label>
              <RadioGroup
                value={answers.communication_style}
                onValueChange={(value) => handleInputChange('communication_style', value)}
                data-testid="communication-style-radio"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="empathetic" id="style_empathetic" />
                  <Label htmlFor="style_empathetic">Empático y comprensivo</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="direct" id="style_direct" />
                  <Label htmlFor="style_direct">Directo y práctico</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="motivational" id="style_motivational" />
                  <Label htmlFor="style_motivational">Motivacional y positivo</Label>
                </div>
              </RadioGroup>
            </div>
          </div>
        );

      case 5:
        return (
          <div className="space-y-4">
            <div>
              <h2 className="text-2xl font-bold mb-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                Confirmación Final
              </h2>
              <p className="text-gray-600">
                Revisa tu información antes de finalizar.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="doubts">¿Tienes alguna duda o comentario adicional?</Label>
              <Textarea
                id="doubts"
                placeholder="Opcional: comparte cualquier duda o comentario..."
                value={answers.doubts}
                onChange={(e) => handleInputChange('doubts', e.target.value)}
                rows={4}
                data-testid="doubts-textarea"
              />
            </div>
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="pt-6">
                <p className="text-sm text-blue-900">
                  <strong>Nombre preferido:</strong> {answers.preferred_name || 'No especificado'}
                </p>
                <p className="text-sm text-blue-900 mt-2">
                  Gracias por completar el cuestionario. Esta información nos ayudará a brindarte la mejor experiencia posible.
                </p>
              </CardContent>
            </Card>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Layout>
      <div className="p-6 max-w-3xl mx-auto" data-testid="questionnaire-page">
        {/* Progress */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-gray-600">Paso {currentStep} de {totalSteps}</span>
            <span className="text-sm font-medium text-gray-600">{Math.round(progress)}%</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        {/* Content */}
        <Card className="glass-card">
          <CardContent className="pt-6">
            {renderStep()}

            {/* Navigation */}
            <div className="flex justify-between mt-8">
              <Button
                variant="outline"
                onClick={handlePrevious}
                disabled={currentStep === 1}
                data-testid="previous-button"
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Anterior
              </Button>

              {currentStep < totalSteps ? (
                <Button
                  onClick={handleNext}
                  className="bg-blue-500 hover:bg-blue-600"
                  data-testid="next-button"
                >
                  Siguiente
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              ) : (
                <Button
                  onClick={handleSubmit}
                  disabled={loading || !answers.preferred_name}
                  className="bg-green-500 hover:bg-green-600"
                  data-testid="submit-button"
                >
                  <Check className="h-4 w-4 mr-1" />
                  {loading ? 'Guardando...' : 'Finalizar'}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default PatientQuestionnaire;
