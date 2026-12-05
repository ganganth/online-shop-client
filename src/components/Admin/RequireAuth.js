import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { isAuthenticated } from '../../util/auth';

export const LOGIN_PATH = '/rj-specialPu/login';

const RequireAuth = () => {
    const location = useLocation();

    if (!isAuthenticated()) {
        return <Navigate to={LOGIN_PATH} replace state={{ from: location.pathname }} />;
    }

    return <Outlet />;
};

export default RequireAuth;
