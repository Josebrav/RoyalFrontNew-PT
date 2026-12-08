import { useSelector } from 'react-redux';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/oauthContext';

const ProtectedRoute = ({ children }) => {
  const { currentUser } = useSelector((state) => state);
  // Al abrir una direccion del panel directo (o recargar), la sesion se restaura del token guardado
  // de forma asincronica: antes se esperaba medio segundo fijo y, si tardaba mas, mandaba al inicio.
  const { loading: authLoading } = useAuth();

  

  // Mientras se verifica, muestra un loader
  if (authLoading) {
    return (
      <div className="w-full h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Si no hay usuario logueado, redirige a home
  if (!currentUser) {
    return <Navigate to="/" replace />;
  }

  // Mods tienen acceso al panel igual que los admins (solo gestión de roles queda admin-only,
  // y eso ya lo bloquea el backend puntualmente donde corresponde).
  if (currentUser.role !== 'admin' && currentUser.role !== 'mod') {
    return <Navigate to="/" replace />;
  }

  // Si es admin, renderiza el componente
  return children;
};

export default ProtectedRoute;
