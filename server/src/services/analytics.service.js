import { Booking } from '../models/Booking.js';
import { ContactRequest } from '../models/ContactRequest.js';
import { Conversation } from '../models/Conversation.js';
import { Destination } from '../models/Destination.js';
import { Flight } from '../models/Flight.js';
import { FlightReservation } from '../models/FlightReservation.js';
import { Hotel } from '../models/Hotel.js';
import { HotelReservation } from '../models/HotelReservation.js';
import { Offer } from '../models/Offer.js';
import { Payment } from '../models/Payment.js';
import { Recommendation } from '../models/Recommendation.js';
import { Review } from '../models/Review.js';
import { User } from '../models/User.js';

export const getAgentOverviewStats = async () => {
  const now = new Date();
  const [
    pendingBookings,
    confirmedBookings,
    completedBookings,
    activeOffers,
    upcomingOffers,
    openRequests,
    clientsCount,
    recentBookings,
    revenueAgg,
    pendingHotelReservations,
    pendingFlightReservations,
    totalHotels,
    totalFlights,
  ] = await Promise.all([
    Booking.countDocuments({ status: 'pending' }),
    Booking.countDocuments({ status: 'confirmed' }),
    Booking.countDocuments({ status: 'completed' }),
    Offer.countDocuments({ isActive: true }),
    Offer.countDocuments({ isActive: true, departureDate: { $gte: now } }),
    ContactRequest.countDocuments({ status: { $in: ['new', 'in_progress'] } }),
    User.countDocuments({ role: 'client', isActive: true }),
    Booking.find()
      .sort({ createdAt: -1 })
      .limit(6)
      .populate('userId', 'firstName lastName email')
      .populate('offerId', 'title slug pricePerPerson currency departureDate')
      .lean(),
    Payment.aggregate([
      { $match: { status: 'paid' } },
      { $group: { _id: '$currency', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    HotelReservation.countDocuments({ status: 'pending' }),
    FlightReservation.countDocuments({ status: 'pending' }),
    Hotel.countDocuments({ isActive: true }),
    Flight.countDocuments({ isActive: true }),
  ]);

  return {
    pendingBookings,
    confirmedBookings,
    completedBookings,
    activeOffers,
    upcomingOffers,
    openRequests,
    clientsCount,
    confirmedRevenue: revenueAgg[0]?.total || 0,
    paidPaymentsCount: revenueAgg[0]?.count || 0,
    recentBookings,
    pendingHotelReservations,
    pendingFlightReservations,
    totalHotels,
    totalFlights,
  };
};

export const getAdminAnalytics = async () => {
  const [
    totalUsers,
    usersByRoleAgg,
    totalDestinations,
    totalOffers,
    activeOffers,
    totalBookings,
    bookingsByStatusAgg,
    revenueByStatusAgg,
    monthlyRevenueAgg,
    topOffersAgg,
    totalConversations,
    totalRecommendations,
    openRequests,
    totalHotels,
    activeHotels,
    totalFlights,
    activeFlights,
    totalHotelReservations,
    totalFlightReservations,
    hotelReservationsByStatusAgg,
    flightReservationsByStatusAgg,
    revenueByModuleAgg,
    recentHotelReservations,
    recentFlightReservations,
    recentBookingsList,
    totalReviews,
  ] = await Promise.all([
    User.countDocuments(),
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    Destination.countDocuments(),
    Offer.countDocuments(),
    Offer.countDocuments({ isActive: true }),
    Booking.countDocuments(),
    Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Payment.aggregate([
      { $group: { _id: '$status', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    Payment.aggregate([
      { $match: { status: 'paid', paidAt: { $ne: null } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$paidAt' } },
          revenue: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]),
    Booking.aggregate([
      { $match: { status: { $in: ['pending', 'confirmed', 'completed'] } } },
      {
        $group: {
          _id: '$offerId',
          bookings: { $sum: 1 },
          travelers: { $sum: '$travelers' },
          revenue: { $sum: '$totalPrice' },
        },
      },
      { $sort: { bookings: -1, revenue: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'offers',
          localField: '_id',
          foreignField: '_id',
          as: 'offer',
        },
      },
      { $unwind: '$offer' },
      {
        $project: {
          _id: 1,
          title: '$offer.title',
          slug: '$offer.slug',
          bookings: 1,
          travelers: 1,
          revenue: 1,
        },
      },
    ]),
    Conversation.countDocuments(),
    Recommendation.countDocuments(),
    ContactRequest.countDocuments({ status: { $in: ['new', 'in_progress'] } }),
    Hotel.countDocuments(),
    Hotel.countDocuments({ isActive: true }),
    Flight.countDocuments(),
    Flight.countDocuments({ isActive: true }),
    HotelReservation.countDocuments(),
    FlightReservation.countDocuments(),
    HotelReservation.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    FlightReservation.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Payment.aggregate([
      { $match: { status: 'paid' } },
      { $group: { _id: '$referenceType', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    HotelReservation.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('userId', 'firstName lastName email')
      .populate('hotelId', 'name slug pricePerNight currency')
      .lean(),
    FlightReservation.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('userId', 'firstName lastName email')
      .populate('flightId', 'flightNumber originCode destinationCode departureTime price currency')
      .lean(),
    Booking.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('userId', 'firstName lastName email')
      .populate('offerId', 'title slug pricePerPerson currency departureDate')
      .lean(),
    Review.countDocuments(),
  ]);

  const usersByRole = { client: 0, agent: 0, admin: 0 };
  for (const r of usersByRoleAgg) {
    if (r._id in usersByRole) usersByRole[r._id] = r.count;
  }

  const bookingsByStatus = { pending: 0, confirmed: 0, rejected: 0, cancelled: 0, completed: 0 };
  for (const s of bookingsByStatusAgg) {
    if (s._id in bookingsByStatus) bookingsByStatus[s._id] = s.count;
  }

  const hotelReservationsByStatus = { pending: 0, confirmed: 0, rejected: 0, cancelled: 0, completed: 0 };
  for (const s of hotelReservationsByStatusAgg) {
    if (s._id in hotelReservationsByStatus) hotelReservationsByStatus[s._id] = s.count;
  }
  const flightReservationsByStatus = { pending: 0, confirmed: 0, rejected: 0, cancelled: 0, completed: 0 };
  for (const s of flightReservationsByStatusAgg) {
    if (s._id in flightReservationsByStatus) flightReservationsByStatus[s._id] = s.count;
  }
  const revenueByModule = { Booking: 0, HotelReservation: 0, FlightReservation: 0 };
  for (const row of revenueByModuleAgg) {
    if (row._id in revenueByModule) revenueByModule[row._id] = row.total;
  }
  const recentReservations = [
    ...recentBookingsList.map((b) => ({
      type: 'Booking',
      id: b._id,
      ref: b.bookingRef,
      status: b.status,
      totalPrice: b.totalPrice,
      currency: b.currency || 'TND',
      createdAt: b.createdAt,
      user: b.userId,
      label: b.offerId?.title?.fr || b.offerId?.title?.en || 'Séjour',
    })),
    ...recentHotelReservations.map((r) => ({
      type: 'HotelReservation',
      id: r._id,
      ref: r.reservationRef,
      status: r.status,
      totalPrice: r.totalPrice,
      currency: r.currency || 'TND',
      createdAt: r.createdAt,
      user: r.userId,
      label: r.hotelId?.name?.fr || r.hotelId?.name?.en || 'Hôtel',
      meta: { checkIn: r.checkIn, checkOut: r.checkOut, nights: r.nights },
    })),
    ...recentFlightReservations.map((r) => ({
      type: 'FlightReservation',
      id: r._id,
      ref: r.reservationRef,
      status: r.status,
      totalPrice: r.totalPrice,
      currency: r.currency || 'TND',
      createdAt: r.createdAt,
      user: r.userId,
      label: r.flightId ? `${r.flightId.originCode} → ${r.flightId.destinationCode}` : 'Vol',
      meta: { flightNumber: r.flightId?.flightNumber, departureTime: r.flightId?.departureTime },
    })),
  ]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 10);

  const paidEntry = revenueByStatusAgg.find((r) => r._id === 'paid');
  const pendingPayEntry = revenueByStatusAgg.find((r) => r._id === 'pending');
  const refundedEntry = revenueByStatusAgg.find((r) => r._id === 'refunded');

  return {
    totals: {
      totalUsers,
      totalClients: usersByRole.client,
      totalAgents: usersByRole.agent,
      totalAdmins: usersByRole.admin,
      totalDestinations,
      totalOffers,
      activeOffers,
      totalBookings,
      totalRevenue: paidEntry?.total || 0,
      pendingRevenue: pendingPayEntry?.total || 0,
      refundedRevenue: refundedEntry?.total || 0,
      totalConversations,
      totalRecommendations,
      openRequests,
      totalHotels,
      activeHotels,
      totalFlights,
      activeFlights,
      totalHotelReservations,
      totalFlightReservations,
      totalReservations: totalBookings + totalHotelReservations + totalFlightReservations,
      totalReviews,
    },
    revenueByModule,
    hotelReservationsByStatus: Object.entries(hotelReservationsByStatus).map(([status, count]) => ({ status, count })),
    flightReservationsByStatus: Object.entries(flightReservationsByStatus).map(([status, count]) => ({ status, count })),
    recentReservations,
    usersByRole: Object.entries(usersByRole).map(([role, count]) => ({ role, count })),
    bookingsByStatus: Object.entries(bookingsByStatus).map(([status, count]) => ({ status, count })),
    monthlyRevenue: monthlyRevenueAgg.map((m) => ({
      month: m._id,
      revenue: m.revenue,
      count: m.count,
    })),
    topOffers: topOffersAgg,
  };
};
