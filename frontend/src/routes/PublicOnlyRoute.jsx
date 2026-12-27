import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function PublicOnlyRoute({ children }) {
  const { user, isAuthenticated, isGeminiKeyConnected } = useAuth();

  if (isAuthenticated) {
    const target =
      user?.role === 'ADMIN'
        ? '/app/admin'
        : isGeminiKeyConnected
          ? '/app/dashboard'
          : '/app/connect-gemini';
    return <Navigate to={target} replace />;
  }

  return children;
}
