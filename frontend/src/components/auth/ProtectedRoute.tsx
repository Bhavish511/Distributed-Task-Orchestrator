import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import useTaskStore from '../../store/taskStore';

const ProtectedRoute: React.FC = () => {
  const token = useTaskStore((state) => state.token);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
