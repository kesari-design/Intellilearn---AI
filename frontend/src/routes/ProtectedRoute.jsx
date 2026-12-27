import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({ children, requireGeminiKey = true }) {
  const { user, isAuthenticated, isGeminiKeyConnected } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Students without a connected valid Gemini API key are routed to onboarding
  if (requireGeminiKey && user?.role === 'STUDENT' && !isGeminiKeyConnected) {
    return <Navigate to="/app/connect-gemini" replace />;
  }

  return children;
}
