/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter, Routes, Route, Outlet, useOutletContext, useLocation } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import Navbar from './components/Navbar';
import BottomNavbar from './components/BottomNavbar';
import Hero from './components/Hero';
import AvailabilityWidget from './components/AvailabilityWidget';
import FacilitiesGrid from './components/FacilitiesGrid';
import AnnouncementTicker from './components/AnnouncementTicker';
import Footer from './components/Footer';
import FinanceSummaryBand from './components/FinanceSummaryBand';
import PublicSubpageWrapper from './components/ui/PublicSubpageWrapper';
import PageLoader from './components/ui/PageLoader';
import ErrorBoundary from './components/ui/ErrorBoundary';
import MaintenancePage from './components/ui/MaintenancePage';
import PWAUpdateToast from './components/ui/PWAUpdateToast';
import OfflineBanner from './components/ui/OfflineBanner';
import ScrollProgressBar from './components/ui/ScrollProgressBar';
import { PWAInstallButton } from './components/PWAInstallButton';

// Below-the-fold sections & modal lazy-loaded to shrink initial landing JS bundle
const TransparencyDashboard = React.lazy(() => import('./components/TransparencyDashboard'));
const GallerySection = React.lazy(() => import('./components/GallerySection'));
const VendorSection = React.lazy(() => import('./components/vendors/VendorSection'));
const FAQSection = React.lazy(() => import('./components/FAQSection'));
const FeedbackSection = React.lazy(() => import('./components/FeedbackSection'));
const ContactSection = React.lazy(() => import('./components/ContactSection'));
const BookingModal = React.lazy(() => import('./components/ui/BookingModal'));
const NotFound = React.lazy(() => import('./pages/NotFound'));

// Lazy-loaded pages for optimal performance and smaller bundle size
const AdminLayout = React.lazy(() => import('./components/admin/AdminLayout'));
const DashboardOverview = React.lazy(() => import('./pages/admin/DashboardOverview'));
const FinanceManager = React.lazy(() => import('./pages/admin/FinanceManager'));
const BookingManager = React.lazy(() => import('./pages/admin/BookingManager'));
const ContentManager = React.lazy(() => import('./pages/admin/ContentManager'));
const InventoryManager = React.lazy(() => import('./pages/admin/InventoryManager'));
const VendorManager = React.lazy(() => import('./pages/admin/VendorManager'));
const AccountRules = React.lazy(() => import('./pages/admin/AccountRules'));
const RulesProcedures = React.lazy(() => import('./pages/RulesProcedures'));
const Login = React.lazy(() => import('./pages/admin/Login'));
const DocumentVerification = React.lazy(() => import('./pages/DocumentVerification'));
const ContractSignPage = React.lazy(() => import('./pages/ContractSignPage'));
const AuditTrailManager = React.lazy(() => import('./pages/admin/AuditTrailManager'));


function MainLayout() {
  const config = useAppStore(state => state.config);
  const isConfigLoaded = useAppStore(state => state.isConfigLoaded);
  const [isBookingOpen, setIsBookingOpen] = React.useState(false);
  const [selectedPackage, setSelectedPackage] = React.useState<string | undefined>();
  const [selectedDate, setSelectedDate] = React.useState<string | undefined>();

  // Prevent flashing the live public site before config/global resolves
  if (config?.webMaintenanceMode === true) {
    return <MaintenancePage config={config} />;
  }

  if (!isConfigLoaded) {
    return <PageLoader message="Memuat Portal..." subMessage="Memeriksa status layanan terbaru..." />;
  }

  const openBooking = (pkg?: string, date?: string) => {
    setSelectedPackage(pkg);
    setSelectedDate(date);
    setIsBookingOpen(true);
  };

  return (
    <div className="min-h-dvh flex flex-col overflow-x-hidden w-full">
      <header className="fixed top-0 left-0 right-0 z-50 shadow-sm">
        <AnnouncementTicker />
        <Navbar onOpenBooking={() => openBooking()} />
        <ScrollProgressBar />
      </header>
      <div className="flex-grow w-full">
        <Outlet context={{ openBooking }} />
        <Footer />
      </div>
      <BottomNavbar onOpenBooking={() => openBooking()} />
      {isBookingOpen && (
        <React.Suspense fallback={null}>
          <BookingModal 
            isOpen={isBookingOpen} 
            onClose={() => {
              setIsBookingOpen(false);
              setSelectedDate(undefined);
            }} 
            selectedPackage={selectedPackage}
            initialDate={selectedDate}
          />
        </React.Suspense>
      )}
      <PWAInstallButton variant="banner" />
    </div>
  );
}

function LandingPage() {
  const { openBooking } = useOutletContext() as { openBooking: (pkg?: string, date?: string) => void };

  return (
    <main>
      <Hero onOpenBooking={() => openBooking()} />
      <FinanceSummaryBand />
      <React.Suspense fallback={<div className="py-12" />}>
        <FAQSection />
        <ContactSection />
      </React.Suspense>
    </main>
  );
}

function SchedulePage({ initialTab }: { initialTab: 'events' | 'tracking' }) {
  const { openBooking } = useOutletContext() as { openBooking: (pkg?: string, date?: string) => void };
  return (
    <PublicSubpageWrapper>
      <AvailabilityWidget initialTab={initialTab} isolated onOpenBooking={openBooking} />
    </PublicSubpageWrapper>
  );
}

function FacilitiesPage() {
  const { openBooking } = useOutletContext() as { openBooking: (pkg?: string, date?: string) => void };
  return (
    <PublicSubpageWrapper>
      <FacilitiesGrid onOpenBooking={(pkg) => openBooking(pkg)} />
    </PublicSubpageWrapper>
  );
}

import { useAppStore } from './store/useAppStore';
import { BRAND_NAME, OFFICIAL_LEGAL_NAME } from './lib/brand';

const ROUTE_TITLES: Record<string, string> = {
  '/': `${BRAND_NAME} — ${OFFICIAL_LEGAL_NAME}`,
  '/jadwal': `Jadwal & Agenda — ${BRAND_NAME}`,
  '/lacak': `Lacak Status Sewa — ${BRAND_NAME}`,
  '/fasilitas': `Fasilitas & Tarif — ${BRAND_NAME}`,
  '/transparansi': `Transparansi Kas — ${BRAND_NAME}`,
  '/galeri': `Galeri & Ulasan — ${BRAND_NAME}`,
  '/mitra': `Mitra UMKM Warga — ${BRAND_NAME}`,
  '/rules': `Aturan & Prosedur — ${BRAND_NAME}`,
  '/verifikasi': `Verifikasi Dokumen — ${OFFICIAL_LEGAL_NAME}`,
  '/login': `Portal Pengurus — ${BRAND_NAME}`,
};

function ScrollManager() {
  const { pathname, hash } = useLocation();

  React.useEffect(() => {
    const title =
      ROUTE_TITLES[pathname] ||
      (pathname.startsWith('/admin')
        ? `Admin — ${BRAND_NAME}`
        : pathname.startsWith('/ttd/') || pathname.startsWith('/sign/')
          ? `Tanda Tangan Dokumen — ${OFFICIAL_LEGAL_NAME}`
          : `${BRAND_NAME} — ${OFFICIAL_LEGAL_NAME}`);
    document.title = title;
  }, [pathname]);

  React.useEffect(() => {
    if (hash) {
      const timer = setTimeout(() => {
        const id = hash.replace('#', '');
        const element = document.getElementById(id);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      }, 60);
      return () => clearTimeout(timer);
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [pathname, hash]);

  return null;
}

export default function App() {
  const initSubscriptions = useAppStore(state => state.initSubscriptions);

  React.useEffect(() => {
    const unsub = initSubscriptions();
    return () => unsub();
  }, [initSubscriptions]);

  return (
    <MotionConfig reducedMotion="user">
    <BrowserRouter>
      <ErrorBoundary>
        <ScrollManager />
        <OfflineBanner />
        <PWAUpdateToast />
        <React.Suspense fallback={<PageLoader />}>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/jadwal" element={<SchedulePage initialTab="events" />} />
            <Route path="/lacak" element={<SchedulePage initialTab="tracking" />} />
            <Route path="/fasilitas" element={<FacilitiesPage />} />
            <Route
              path="/transparansi"
              element={
                <PublicSubpageWrapper>
                  <TransparencyDashboard />
                </PublicSubpageWrapper>
              }
            />
            <Route
              path="/mitra"
              element={
                <PublicSubpageWrapper>
                  <VendorSection />
                </PublicSubpageWrapper>
              }
            />
            <Route
              path="/galeri"
              element={
                <PublicSubpageWrapper>
                  <GallerySection />
                  <FeedbackSection />
                </PublicSubpageWrapper>
              }
            />
            <Route path="/rules" element={<RulesProcedures />} />
          </Route>
          <Route path="/login" element={<Login />} />
          <Route path="/verifikasi" element={<DocumentVerification />} />
          <Route path="/ttd/:signCode" element={<ContractSignPage />} />
          <Route path="/sign/:bookingId" element={<ContractSignPage />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<DashboardOverview />} />
            <Route path="bookings" element={<BookingManager />} />
            <Route path="finance" element={<FinanceManager />} />
            <Route path="inventory" element={<InventoryManager />} />
            <Route path="vendors" element={<VendorManager />} />
            <Route path="rules" element={<AccountRules />} />
            <Route path="audit-logs" element={<AuditTrailManager />} />
            <Route path="settings" element={<ContentManager />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
        </React.Suspense>
      </ErrorBoundary>
    </BrowserRouter>
    </MotionConfig>
  );
}
