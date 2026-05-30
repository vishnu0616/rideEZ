package com.rideez.service;

import com.rideez.entity.Booking;
import com.rideez.entity.Booking.BookingStatus;
import com.rideez.entity.Ride;
import com.rideez.entity.Ride.RideStatus;
import com.rideez.entity.User;
import com.rideez.repository.BookingRepository;
import com.rideez.repository.RideRepository;
import com.rideez.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class BookingService {
    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private RideRepository rideRepository;

    @Autowired
    private UserRepository userRepository;

    public Booking bookRide(Long rideId, Long passengerId) {
        Ride ride = rideRepository.findById(rideId)
                .orElseThrow(() -> new RuntimeException("Ride not found"));

        User passenger = userRepository.findById(passengerId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Check if ride is available
        if (ride.getStatus() != RideStatus.CREATED) {
            throw new RuntimeException("Ride is not available for booking");
        }

        // Check if already booked
        if (bookingRepository.existsByRideAndPassengerAndBookingStatus(ride, passenger, BookingStatus.CONFIRMED)) {
            throw new RuntimeException("You have already booked this ride");
        }

        // Check if pending booking exists
        if (bookingRepository.existsByRideAndPassengerAndBookingStatus(ride, passenger, BookingStatus.PENDING)) {
            throw new RuntimeException("You have already requested this ride");
        }

        // Check available seats
        List<Booking> confirmedBookings = bookingRepository.findByRideAndBookingStatus(ride, BookingStatus.CONFIRMED);
        if (confirmedBookings.size() >= ride.getAvailableSeats()) {
            throw new RuntimeException("No seats available");
        }

        // Create booking with PENDING status (driver needs to accept)
        Booking booking = new Booking();
        booking.setRide(ride);
        booking.setPassenger(passenger);
        booking.setBookingStatus(BookingStatus.PENDING);

        booking = bookingRepository.save(booking);

        return booking;
    }

    public Booking acceptBooking(Long bookingId, Long riderId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));

        Ride ride = booking.getRide();
        
        if (!ride.getRider().getId().equals(riderId)) {
            throw new RuntimeException("Only the ride owner can accept bookings");
        }

        if (booking.getBookingStatus() != BookingStatus.PENDING) {
            throw new RuntimeException("Booking is not pending");
        }

        // Check available seats
        List<Booking> confirmedBookings = bookingRepository.findByRideAndBookingStatus(ride, BookingStatus.CONFIRMED);
        if (confirmedBookings.size() >= ride.getAvailableSeats()) {
            throw new RuntimeException("No seats available");
        }

        booking.setBookingStatus(BookingStatus.CONFIRMED);
        booking = bookingRepository.save(booking);

        // Update ride status to BOOKED if this is the first confirmed booking
        if (confirmedBookings.isEmpty()) {
            ride.setStatus(RideStatus.BOOKED);
            rideRepository.save(ride);
        }

        // Cancel other pending bookings for this ride
        List<Booking> pendingBookings = bookingRepository.findByRideAndBookingStatus(ride, BookingStatus.PENDING);
        for (Booking pb : pendingBookings) {
            if (!pb.getId().equals(bookingId)) {
                pb.setBookingStatus(BookingStatus.CANCELLED);
                bookingRepository.save(pb);
            }
        }

        return booking;
    }

    public Booking rejectBooking(Long bookingId, Long riderId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));

        Ride ride = booking.getRide();
        
        if (!ride.getRider().getId().equals(riderId)) {
            throw new RuntimeException("Only the ride owner can reject bookings");
        }

        if (booking.getBookingStatus() != BookingStatus.PENDING) {
            throw new RuntimeException("Booking is not pending");
        }

        booking.setBookingStatus(BookingStatus.CANCELLED);
        return bookingRepository.save(booking);
    }

    public List<Booking> getPassengerBookings(Long passengerId) {
        User passenger = userRepository.findById(passengerId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return bookingRepository.findByPassenger(passenger);
    }

    public List<Booking> getRideBookings(Long rideId) {
        Ride ride = rideRepository.findById(rideId)
                .orElseThrow(() -> new RuntimeException("Ride not found"));
        return bookingRepository.findByRide(ride);
    }

    public List<Booking> getPendingBookingsForRider(Long riderId) {
        // TODO Auto-generated method stub
        throw new UnsupportedOperationException("Unimplemented method 'getPendingBookingsForRider'");
    }
}








