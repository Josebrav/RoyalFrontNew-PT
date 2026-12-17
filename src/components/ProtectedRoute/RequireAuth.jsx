import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/oauthContext';
import { rememberAfterAuth } from '../../utils/afterAuth';

// Gates any route behind login (used for the games catalog/detail/play pages) — guests get
// bounced to the lobby with the registration modal auto-opened, reusing the same
// window event the "Registrarse" button already dispatches.
export default function RequireAuth({ children }) {
  const { currentUser } = useSelector((state) => state);
  // On a fresh page load (reload, or a game opened via window.open in a new tab) the session
  // is restored from the saved token asynchronously — currentUser in Redux is briefly empty
  // even for someone who's actually logged in. Waiting for that restore to finish is what stops
  // a real session from getting bounced to the lobby by a false "not logged in" read.
  const { loading: authLoading } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (!authLoading && !currentUser?.id) {
      // al registrarse o entrar, vuelve directo a este juego (no al inicio)
      rememberAfterAuth(location.pathname + location.search);
      window.dispatchEvent(new Event('open-register-modal'));
    }
  }, [authLoading, currentUser?.id, location.pathname, location.search]);

  if (authLoading) {
    return (
      <div className="w-full h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!currentUser?.id) {
    return <Navigate to="/" replace />;
  }

  return children;
}
