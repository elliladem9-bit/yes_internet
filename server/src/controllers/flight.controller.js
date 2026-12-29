import { Airline } from '../models/Airline.js';
import { Flight } from '../models/Flight.js';
import { FlightReservation } from '../models/FlightReservation.js';
import {
  getFlightOptions,
  isLiveFlightProviderConfigured,
  searchFlights,
} from '../services/flight.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listFlights = asyncHandler(async (req, res) => {
  const isStaff = Boolean(req.user && ['agent', 'admin'].includes(req.user.role));
  const result = await searchFlights(req.query, {
    includeInactive: isStaff && req.query.includeInactive === 'true',
  });
  res.json({ success: true, ...result, data: result.outbound });
});

export const getFlightOptionsHandler = asyncHandler(async (_req, res) => {
  const options = await getFlightOptions();
  res.json({ success: true, data: options });
});

export const listAirlines = asyncHandler(async (_req, res) => {
  const airlines = await Airline.find({ isActive: true }).sort({ name: 1 }).lean();
  res.json({ success: true, data: airlines });
});

export const createAirline = asyncHandler(async (req, res) => {
  const existing = await Airline.findOne({ iataCode: req.body.iataCode.toUpperCase() });
  if (existing) throw ApiError.conflict('Airline with this IATA code already exists', 'AIRLINE_EXISTS');
  const airline = await Airline.create({ ...req.body, iataCode: req.body.iataCode.toUpperCase() });
  res.status(201).json({ success: true, data: airline });
});

export const getFlight = asyncHandler(async (req, res) => {
  const flight = await Flight.findById(req.params.id).populate('airlineId').lean();
  if (!flight) throw ApiError.notFound('Flight not found');
  const isStaff = req.user && ['agent', 'admin'].includes(req.user.role);
  if (!flight.isActive && !isStaff) throw ApiError.notFound('Flight not found');
  res.json({
    success: true,
    data: flight,
    meta: {
      demoMode: true,
      liveProviderConfigured: isLiveFlightProviderConfigured(),
    },
  });
});

export const createFlight = asyncHandler(async (req, res) => {
  const airline = await Airline.findById(req.body.airlineId);
  if (!airline) throw ApiError.badRequest('Airline not found');

  const availableSeats =
    req.body.availableSeats !== undefined ? req.body.availableSeats : req.body.totalSeats;

  const flight = await Flight.create({
    ...req.body,
    availableSeats,
    currency: (req.body.currency || 'TND').toUpperCase(),
    createdBy: req.user._id,
  });
  const populated = await Flight.findById(flight._id).populate('airlineId');
  res.status(201).json({ success: true, data: populated });
});

export const updateFlight = asyncHandler(async (req, res) => {
  const flight = await Flight.findById(req.params.id);
  if (!flight) throw ApiError.notFound('Flight not found');
  if (req.body.airlineId) {
    const airline = await Airline.findById(req.body.airlineId);
    if (!airline) throw ApiError.badRequest('Airline not found');
  }

  Object.assign(flight, req.body);
  if (flight.availableSeats > flight.totalSeats) {
    throw ApiError.badRequest('Available seats cannot exceed total seats');
  }
  if (flight.arrivalTime <= flight.departureTime) {
    throw ApiError.badRequest('Arrival time must be after departure time');
  }
  await flight.save();
  const populated = await Flight.findById(flight._id).populate('airlineId');
  res.json({ success: true, data: populated });
});

export const deleteFlight = asyncHandler(async (req, res) => {
  const flight = await Flight.findById(req.params.id);
  if (!flight) throw ApiError.notFound('Flight not found');

  const activeReservations = await FlightReservation.countDocuments({
    flightId: flight._id,
    status: { $in: ['pending', 'confirmed'] },
  });
  if (activeReservations > 0) {
    throw ApiError.conflict(
      `Cannot delete flight with ${activeReservations} active reservation(s).`,
      'FLIGHT_HAS_RESERVATIONS'
    );
  }
  await flight.deleteOne();
  res.json({ success: true, message: 'Flight deleted successfully' });
});
