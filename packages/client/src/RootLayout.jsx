// File: packages/client/src/RootLayout.jsx

import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import { Toaster } from 'react-hot-toast';
import SuccessBanner from './components/SuccessBanner';

export default function RootLayout() {
    return (
        <div className="flex flex-col min-h-screen bg-background text-foreground">
          
            <Toaster 
              position="top-center"
              reverseOrder={false}
              toastOptions={{
                className: 'bg-card text-card-foreground border border-border',
                duration: 4000,
              }}
            />
          
            
            <Navbar />
            <SuccessBanner /> 
            
            <main className="flex-grow pt-16">
                <Outlet />
            </main>
            <Footer />
        </div>
    );
}