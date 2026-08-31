import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthentication } from "../contexts/AuthenticationContext";

/** Optional account boundary for hosted-only surfaces. Local CAD routes do not use it. */
export default function RequireAuthentication() {
  const { authentication } = useAuthentication();
  const location = useLocation();
  if (!authentication.isAuthenticated) {
    return <Navigate to="/auth/signin" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}
