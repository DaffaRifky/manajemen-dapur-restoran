import { Navigate, Outlet, useLocation, useOutletContext } from "react-router";

export default function RoleProtectedRoutes({ role: requiredRole }) {
    const userRole = useOutletContext();
    const location = useLocation();

    if (userRole !== requiredRole) {
        return <Navigate to="/unauthorized" replace state={{ from: location.pathname }} />;
    }

    return <Outlet />;
}
