import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import ErrorBoundary from './ErrorBoundary';
import { CartProvider } from '@/hooks/useCart';
import { ThemeProvider } from '@/contexts/ThemeContext';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ShoppingCart from '@/components/ShoppingCart';
import CartDeepLinkHandler from '@/components/CartDeepLinkHandler';

function App() {
  const [isCartOpen, setIsCartOpen] = useState(false);
  const location = useLocation();

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <CartProvider>
          <CartDeepLinkHandler />
          <div className="min-h-screen flex flex-col bg-slate-50">
            <Helmet>
              <link rel="preconnect" href="https://fonts.googleapis.com" />
              <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="true" />
              <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />
            </Helmet>

            <Header onCartClick={() => setIsCartOpen(true)} />
            <ShoppingCart isCartOpen={isCartOpen} setIsCartOpen={setIsCartOpen} />

            <main className="flex-grow">
              <Outlet />
            </main>

            <Footer />
          </div>
        </CartProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;