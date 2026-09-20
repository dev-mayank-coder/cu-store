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
import Checkout from './pages/storefront/Checkout';
import Orders from './pages/storefront/Orders';
import ManagerDashboard from './pages/manager/ManagerDashboard';
import SuperAdminDashboard from './pages/admin/SuperAdminDashboard';
import Login from './pages/auth/Login';
import ProtectedRoute from './components/common/ProtectedRoute';
import MobileBottomNav from './components/layout/MobileBottomNav';

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <ProductProvider>
          <CartProvider>
            <div className="min-h-screen flex flex-col bg-cu-dark text-slate-100 selection:bg-emerald-500 selection:text-slate-950 font-sans">
              <Navbar />
              <main className="flex-grow">
                <Routes>
                  {/* Individual Storefront Pages Connected via Navigation Buttons */}
                  <Route path="/" element={<PracticalFilesPage />} />
                  <Route path="/practical-files" element={<PracticalFilesPage />} />
                  <Route path="/blank-a4-sheets" element={<BlankA4SheetsPage />} />
                  <Route path="/orders" element={<Orders />} />

                  {/* Checkout & Login */}
                  <Route path="/checkout" element={<Checkout />} />
                  <Route path="/login" element={<Login />} />

                  {/* Manager & Admin Dashboards */}
                  <Route 
                    path="/manager" 
                    element={
                      <ProtectedRoute allowedRoles={['manager', 'admin']}>
                        <ManagerDashboard />
                      </ProtectedRoute>
                    } 
                  />
                  <Route 
                    path="/admin" 
                    element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <SuperAdminDashboard />
                      </ProtectedRoute>
                    } 
                  />
                  <Route 
                    path="/master-admin" 
                    element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <SuperAdminDashboard />
                      </ProtectedRoute>
                    } 
                  />
                  <Route 
                    path="/cu-admin-vault" 
                    element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <SuperAdminDashboard />
                      </ProtectedRoute>
                    } 
                  />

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
