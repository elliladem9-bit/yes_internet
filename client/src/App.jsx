import {
  BarChart3,
  Bot,
  Building2,
  Calendar,
  CalendarCheck,
  CreditCard,
  Globe2,
  Heart,
  ImagePlus,
  Inbox,
  LayoutDashboard,
  Megaphone,
  MessageSquare,
  Plane,
  Sparkles,
  Star,
  Tag,
  User,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/common/ProtectedRoute.jsx';
import { DashboardLayout } from './layouts/DashboardLayout.jsx';
import { PublicLayout } from './layouts/PublicLayout.jsx';
import { AdminOverview, AuditAIPage, ManageUsersPage } from './pages/admin/AdminPages.jsx';
import {
  AgentOverview,
  ManageBookingsPage,
  ManageClientsPage,
  ManageDestinationsPage,
  ManageOffersPage,
  ManagePaymentsPage,
  ManageRequestsPage,
} from './pages/agent/AgentPages.jsx';
import { LoginPage } from './pages/auth/LoginPage.jsx';
import { RegisterPage } from './pages/auth/RegisterPage.jsx';
import {
  ClientOverview,
  ClientProfilePage,
  MyBookingsPage,
  MyConversationsPage,
  MyFavoritesPage,
  MyPaymentsPage,
  MyRecommendationsPage,
  MyReservationsPage,
} from './pages/client/ClientPages.jsx';
import { ManageHotelPhotosPage } from './pages/management/HotelPhotosPage.jsx';
import {
  ManageFlightsPage,
  ManageHotelsPage,
  ManageReservationsPage,
  ManageReviewsPage,
} from './pages/management/ManagementPages.jsx';
import { ManagePromotionsPage } from './pages/management/PromotionsPage.jsx';
import { AboutPage } from './pages/public/AboutPage.jsx';
import { ContactPage } from './pages/public/ContactPage.jsx';
import { DestinationDetailPage } from './pages/public/DestinationDetailPage.jsx';
import { DestinationsPage } from './pages/public/DestinationsPage.jsx';
import { FlightsPage } from './pages/public/FlightsPage.jsx';
import { HomePage } from './pages/public/HomePage.jsx';
import { HotelDetailPage } from './pages/public/HotelDetailPage.jsx';
import { HotelsPage } from './pages/public/HotelsPage.jsx';
import { OfferDetailPage } from './pages/public/OfferDetailPage.jsx';
import { OffersPage } from './pages/public/OffersPage.jsx';
import { RecommendationsPage } from './pages/public/RecommendationsPage.jsx';

export default function App() {
  const { t } = useTranslation();

  const clientNav = [
    { to: '/client', label: t('nav.dashboard'), icon: LayoutDashboard, end: true },
    { to: '/client/reservations', label: t('client.myReservations', 'Mes réservations'), icon: CalendarCheck },
    { to: '/client/bookings', label: t('client.myBookings', 'Mes séjours'), icon: Calendar },
    { to: '/client/favorites', label: t('client.favorites', 'Favoris'), icon: Heart },
    { to: '/client/payments', label: t('client.myInvoices', 'Factures & paiements'), icon: CreditCard },
    { to: '/client/recommendations', label: t('nav.recommendations'), icon: Sparkles },
    { to: '/client/conversations', label: t('chatbot.title'), icon: MessageSquare },
    { to: '/client/profile', label: t('nav.profile', 'Mon profil'), icon: User },
  ];

  const agentNav = [
    { to: '/agent', label: t('nav.dashboard'), icon: LayoutDashboard, end: true },
    { to: '/agent/reservations', label: t('nav.reservations', 'Réservations'), icon: CalendarCheck },
    { to: '/agent/bookings', label: t('client.myBookings', 'Séjours'), icon: Calendar },
    { to: '/agent/hotels', label: t('nav.hotels', 'Hôtels'), icon: Building2 },
    { to: '/agent/flights', label: t('nav.flights', 'Vols'), icon: Plane },
    { to: '/agent/offers', label: t('nav.offers'), icon: Tag },
    { to: '/agent/destinations', label: t('nav.destinations'), icon: Globe2 },
    { to: '/agent/clients', label: t('nav.clients', 'Clients'), icon: Users },
    { to: '/agent/payments', label: t('nav.payments', 'Paiements'), icon: CreditCard },
    { to: '/agent/requests', label: t('nav.requests', 'Demandes'), icon: Inbox },
  ];

  const adminNav = [
    { to: '/admin', label: t('nav.analytics', 'Analytics'), icon: BarChart3, end: true },
    { to: '/admin/reservations', label: t('nav.reservations', 'Réservations'), icon: CalendarCheck },
    { to: '/admin/bookings', label: t('client.myBookings', 'Séjours'), icon: Calendar },
    { to: '/admin/hotels', label: t('nav.hotels', 'Hôtels'), icon: Building2 },
    { to: '/admin/hotel-photos', label: t('nav.hotelPhotos', 'Photos hôtels'), icon: ImagePlus },
    { to: '/admin/flights', label: t('nav.flights', 'Vols'), icon: Plane },
    { to: '/admin/destinations', label: t('nav.destinations'), icon: Globe2 },
    { to: '/admin/offers', label: t('nav.offers'), icon: Tag },
    { to: '/admin/promotions', label: t('nav.promotions', 'Barre promo'), icon: Megaphone },
    { to: '/admin/reviews', label: t('nav.reviews', 'Avis'), icon: Star },
    { to: '/admin/users', label: t('nav.users', 'Utilisateurs'), icon: Users },
    { to: '/admin/payments', label: t('nav.payments', 'Paiements'), icon: CreditCard },
    { to: '/admin/requests', label: t('nav.requests', 'Demandes'), icon: Inbox },
    { to: '/admin/ai-audit', label: t('nav.aiAudit', 'Audit IA'), icon: Bot },
  ];

  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/hotels" element={<HotelsPage />} />
        <Route path="/hotels/:idOrSlug" element={<HotelDetailPage />} />
        <Route path="/flights" element={<FlightsPage />} />
        <Route path="/destinations" element={<DestinationsPage />} />
        <Route path="/destinations/:slug" element={<DestinationDetailPage />} />
        <Route path="/offers" element={<OffersPage />} />
        <Route path="/offers/:idOrSlug" element={<OfferDetailPage />} />
        <Route path="/recommendations" element={<RecommendationsPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route
        path="/client"
        element={
          <ProtectedRoute allowedRoles={['client', 'agent', 'admin']}>
            <DashboardLayout title={t('nav.clientSpace')} navItems={clientNav} />
          </ProtectedRoute>
        }
      >
        <Route index element={<ClientOverview />} />
        <Route path="reservations" element={<MyReservationsPage />} />
        <Route path="bookings" element={<MyBookingsPage />} />
        <Route path="favorites" element={<MyFavoritesPage />} />
        <Route path="payments" element={<MyPaymentsPage />} />
        <Route path="recommendations" element={<MyRecommendationsPage />} />
        <Route path="conversations" element={<MyConversationsPage />} />
        <Route path="profile" element={<ClientProfilePage />} />
      </Route>

      <Route
        path="/agent"
        element={
          <ProtectedRoute allowedRoles={['agent', 'admin']}>
            <DashboardLayout title={t('nav.agentSpace')} navItems={agentNav} />
          </ProtectedRoute>
        }
      >
        <Route index element={<AgentOverview />} />
        <Route path="reservations" element={<ManageReservationsPage />} />
        <Route path="bookings" element={<ManageBookingsPage />} />
        <Route path="hotels" element={<ManageHotelsPage />} />
        <Route path="flights" element={<ManageFlightsPage />} />
        <Route path="clients" element={<ManageClientsPage />} />
        <Route path="offers" element={<ManageOffersPage />} />
        <Route path="destinations" element={<ManageDestinationsPage />} />
        <Route path="payments" element={<ManagePaymentsPage />} />
        <Route path="requests" element={<ManageRequestsPage />} />
      </Route>

      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DashboardLayout title={t('nav.adminSpace')} navItems={adminNav} />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminOverview />} />
        <Route path="reservations" element={<ManageReservationsPage />} />
        <Route path="bookings" element={<ManageBookingsPage />} />
        <Route path="hotels" element={<ManageHotelsPage />} />
        <Route path="hotel-photos" element={<ManageHotelPhotosPage />} />
        <Route path="promotions" element={<ManagePromotionsPage />} />
        <Route path="flights" element={<ManageFlightsPage />} />
        <Route path="reviews" element={<ManageReviewsPage />} />
        <Route path="users" element={<ManageUsersPage />} />
        <Route path="destinations" element={<ManageDestinationsPage />} />
        <Route path="offers" element={<ManageOffersPage />} />
        <Route path="payments" element={<ManagePaymentsPage />} />
        <Route path="requests" element={<ManageRequestsPage />} />
        <Route path="ai-audit" element={<AuditAIPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
