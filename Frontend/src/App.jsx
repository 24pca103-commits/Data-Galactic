import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import HomePage from './components/HomePage';
import FloatingActions from './components/FloatingActions';
import Footer from './components/Footer';
import ScrollToTop from './components/ScrollToTop';

const ServiceDetailPage = lazy(() => import('./components/ServiceDetailPage'));
const IndustryDetailPage = lazy(() => import('./components/IndustryDetailPage'));
const ServicesPage = lazy(() => import('./components/ServicesPage'));
const IndustriesPage = lazy(() => import('./components/IndustriesPage'));
const PortfolioPage = lazy(() => import('./components/PortfolioPage'));
const AboutPage = lazy(() => import('./components/AboutPage'));
const HowItWorksPage = lazy(() => import('./components/HowItWorksPage'));
const SecurityPage = lazy(() => import('./components/SecurityPage'));
const TestimonialsPage = lazy(() => import('./components/TestimonialsPage'));
const ContactPage = lazy(() => import('./components/ContactPage'));
const PrivacyPolicyPage = lazy(() => import('./components/PrivacyPolicyPage'));
const TermsPage = lazy(() => import('./components/TermsPage'));
const AdminPortal = lazy(() => import('./components/AdminPortal'));

const RouteLoader = () => (
  <div className="min-h-[60vh] flex items-center justify-center bg-[#05142f] text-slate-200">
    <div className="flex items-center gap-3 text-sm font-semibold">
      <div className="w-5 h-5 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
      <span>Loading DataGalactic...</span>
    </div>
  </div>
);

function AppLayout() {
  const location = useLocation();
  const isAdminRoute = location.pathname === '/admin' || location.pathname.startsWith('/admin/');

  if (isAdminRoute) {
    return (
      <Suspense fallback={<RouteLoader />}>
        <Routes>
          <Route path="/admin" element={<AdminPortal />} />
          <Route path="/admin/*" element={<AdminPortal />} />
        </Routes>
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-white text-slate-800 flex flex-col font-sans relative selection:bg-sky-500 selection:text-white">
      {/* Navigation Bar with Sub-menus */}
      <Navbar />

      {/* Dynamic Route View */}
      <div className="flex-grow">
        <Suspense fallback={<RouteLoader />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/services/:serviceId" element={<ServiceDetailPage />} />
            <Route path="/industries" element={<IndustriesPage />} />
            <Route path="/industries/:industryId" element={<IndustryDetailPage />} />
            <Route path="/portfolio" element={<PortfolioPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/security" element={<SecurityPage />} />
            <Route path="/testimonials" element={<TestimonialsPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/privacy" element={<PrivacyPolicyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="*" element={<HomePage />} />
          </Routes>
        </Suspense>
      </div>

      {/* Floating Actions (WhatsApp + Scroll to Top) */}
      <FloatingActions />

      {/* Global Footer */}
      <Footer />
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AppLayout />
    </BrowserRouter>
  );
}

export default App;
