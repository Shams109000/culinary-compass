import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';

const MainLayout = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] overflow-x-clip">
      <Navbar />
      <main className="flex-1 flex flex-col min-w-0">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default MainLayout;
