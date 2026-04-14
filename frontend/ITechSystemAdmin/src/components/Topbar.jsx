import React from 'react';
import { useAuth } from '../context/AuthContext';

export const Topbar = () => {
  const { admin } = useAuth();

  return (
    <div className="topbar">
      <div className="topbar-content">
        <h2 className="topbar-title">Welcome to Admin Dashboard</h2>
        <div className="topbar-user">
          <span className="user-avatar">{admin?.avatar}</span>
          <span className="user-name">{admin?.name}</span>
        </div>
      </div>
    </div>
  );
};
