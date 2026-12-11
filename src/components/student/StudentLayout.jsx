import React from 'react';
import { Outlet } from 'react-router-dom';
import StudentWorkspaceNav from './StudentWorkspaceNav';

const StudentLayout = () => (
  <div className="dashboard-page" style={{ minHeight: '100vh', padding: '8rem 4rem 6rem', position: 'relative' }}>
    <div className="glowing-blob-container">
      <div className="glowing-blob blob-blue blob-float-1" style={{ top: '-10%', left: '-10%' }} />
      <div className="glowing-blob blob-violet blob-float-2" style={{ bottom: '-10%', right: '-10%' }} />
    </div>
    <div className="container" style={{ position: 'relative', zIndex: 10, maxWidth: '1100px' }}>
      <StudentWorkspaceNav />
      <Outlet />
    </div>
  </div>
);

export default StudentLayout;
