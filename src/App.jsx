import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProductProvider } from './context/ProductContext';
import { CartProvider } from './context/CartContext';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import CartDrawer from './components/modals/CartDrawer';
import PracticalFilesPage from './pages/storefront/PracticalFilesPage';
import BlankA4SheetsPage from './pages/storefront/BlankA4SheetsPage';
import EssentialsPage from './pages/storefront/EssentialsPage';
import ComingSoonPage from './pages/storefront/ComingSoonPage';
import Checkout from './pages/storefront/Checkout';
import Orders from './pages/storefront/Orders';
import MobileBottomNav from './components/layout/MobileBottomNav';
import StoreClosedAnnouncementModal from './components/modals/StoreClosedAnnouncementModal';
import { prewarmBackend } from './utils/api';

export default function App() {
  React.useEffect(() => {
    prewarmBackend();
  }, []);

  return (
    <Router>
      <AuthProvider>
        <ProductProvider>
          <CartProvider>
            <StoreClosedAnnouncementModal />
            <div className="min-h-screen flex flex-col bg-cu-dark text-slate-100 selection:bg-emerald-500 selection:text-slate-950 font-sans">
              <Navbar />
              <main className="flex-grow">
                <Routes>
                  {/* Storefront Pages */}
                  <Route path="/" element={<PracticalFilesPage />} />
                  <Route path="/practical-files" element={<PracticalFilesPage />} />
                  <Route path="/blank-a4-sheets" element={<BlankA4SheetsPage />} />
                  <Route path="/printx" element={<ComingSoonPage type="printx" />} />
                  <Route path="/PrintX" element={<Navigate to="/printx" replace />} />
                  <Route path="/essentials" element={<EssentialsPage />} />
                  <Route path="/orders" element={<Orders />} />

                  {/* Checkout */}
                  <Route path="/checkout" element={<Checkout />} />

                  {/* Fallback */}
                  <Route path="*" element={<Navigate to="/practical-files" replace />} />
                </Routes>
              </main>
              <MobileBottomNav />
              <CartDrawer />
              <Footer />
            </div>
          </CartProvider>
        </ProductProvider>
      </AuthProvider>
    </Router>
  );
}
