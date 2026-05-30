// Main Application Logic
class App {
    constructor() {
        this.currentUser = null;
        this.activeRide = null;
        this.setupEventListeners();
    }

    init() {
        this.currentUser = authManager.getCurrentUser();
        if (!this.currentUser) {
            authManager.showAuth();
            return;
        }

        this.loadDashboard();
    }

    setupEventListeners() {
        // Navigation
        document.getElementById('navDashboard')?.addEventListener('click', () => {
            this.loadDashboard();
            this.setActiveNav('navDashboard');
        });

        document.getElementById('navRides')?.addEventListener('click', () => {
            this.loadMyRides();
            this.setActiveNav('navRides');
        });

        document.getElementById('navBookings')?.addEventListener('click', () => {
            this.loadMyBookings();
            this.setActiveNav('navBookings');
        });

        // Hero buttons for quick access to main actions
        document.getElementById('heroOfferRideBtn')?.addEventListener('click', () => {
            // Riders go straight to create-ride flow; passengers see info
            if (this.currentUser?.role === 'RIDER') {
                this.setActiveNav('navDashboard');
                this.loadDashboard().then(() => this.showCreateRideModal());
            } else {
                alert('You are registered as a passenger. To offer rides, create a rider account.');
            }
        });

        document.getElementById('heroFindRideBtn')?.addEventListener('click', () => {
            // Passengers go to search; riders see info
            if (this.currentUser?.role === 'PASSENGER') {
                this.setActiveNav('navDashboard');
                this.loadDashboard().then(() => {
                    document.getElementById('passenger-dashboard')?.scrollIntoView({ behavior: 'smooth' });
                });
            } else {
                alert('You are registered as a rider. Switch to a passenger account to find rides.');
            }
        });

        // Create Ride
        document.getElementById('createRideBtn')?.addEventListener('click', () => {
            this.showCreateRideModal();
        });

        document.getElementById('createRideForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleCreateRide();
        });

        // Modal close
        document.querySelectorAll('.close').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.target.closest('.modal').classList.add('hidden');
            });
        });

        // Close notifications
        document.getElementById('closeNotifications')?.addEventListener('click', () => {
            document.getElementById('driver-notifications').classList.add('hidden');
        });

        // Create ride form submit
        document.getElementById('createRideSubmitBtn')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.handleCreateRide();
        });

        // End Ride
        document.getElementById('endRideBtn')?.addEventListener('click', () => {
            this.handleEndRide();
        });

        // SOS Button
        document.getElementById('sosBtn')?.addEventListener('click', () => {
            this.handleSOS();
        });
    }

    setActiveNav(navId) {
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.getElementById(navId)?.classList.add('active');
    }

    async loadDashboard() {
        // Hide all pages first
        document.querySelectorAll('.dashboard').forEach(el => el.classList.add('hidden'));
        
        const role = this.currentUser.role;
        
        if (role === 'RIDER') {
            document.getElementById('rider-dashboard').classList.remove('hidden');
            document.getElementById('passenger-dashboard').classList.add('hidden');
            document.getElementById('my-rides-page').classList.add('hidden');
            document.getElementById('my-bookings-page').classList.add('hidden');
            await this.loadRiderDashboard();
            // Check for pending bookings
            this.checkPendingBookings();
        } else {
            document.getElementById('rider-dashboard').classList.add('hidden');
            document.getElementById('passenger-dashboard').classList.remove('hidden');
            document.getElementById('my-rides-page').classList.add('hidden');
            document.getElementById('my-bookings-page').classList.add('hidden');
            await this.loadPassengerDashboard();
        }
    }

    async loadRiderDashboard() {
        try {
            // Initialize rider map if needed - wait for container to be visible
            if (window.mapsManager && typeof L !== 'undefined') {
                setTimeout(() => {
                    const riderMapEl = document.getElementById('rider-map');
                    if (riderMapEl && !window.mapsManager.riderMap) {
                        // Force container to be visible
                        riderMapEl.style.display = 'block';
                        riderMapEl.style.height = '500px';
                        window.mapsManager.initMaps();
                        // Invalidate size after a moment to ensure proper rendering
                        setTimeout(() => {
                            if (window.mapsManager.riderMap) {
                                window.mapsManager.riderMap.invalidateSize();
                            }
                        }, 100);
                    }
                }, 500);
            }
            
            const rides = await api.getMyRides();
            this.displayRiderRides(rides);
        } catch (error) {
            console.error('Error loading rides:', error);
        }
    }

    async loadPassengerDashboard() {
        // Initialize map if needed - wait for container to be visible
        if (window.mapsManager && typeof L !== 'undefined') {
            setTimeout(() => {
                const passengerMapEl = document.getElementById('passenger-map');
                if (passengerMapEl && !window.mapsManager.passengerMap) {
                    // Force container to be visible
                    passengerMapEl.style.display = 'block';
                    passengerMapEl.style.height = '500px';
                    window.mapsManager.initMaps();
                    // Invalidate size after a moment
                    setTimeout(() => {
                        if (window.mapsManager.passengerMap) {
                            window.mapsManager.passengerMap.invalidateSize();
                        }
                    }, 100);
                }
            }, 500);
        } else {
            console.error('MapsManager or Leaflet not available');
        }

        // Set default date to today
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('searchDate').value = today;

        // Setup pick location buttons
        document.getElementById('pickSourceBtn')?.addEventListener('click', () => {
            if (window.mapsManager) {
                window.mapsManager.enablePickingMode('source');
                alert('Click on the map to select your pickup location');
            }
        });

        document.getElementById('pickDestBtn')?.addEventListener('click', () => {
            if (window.mapsManager) {
                window.mapsManager.enablePickingMode('dest');
                alert('Click on the map to select your drop location');
            }
        });

        // Setup search button
        document.getElementById('searchRidesBtn')?.addEventListener('click', async () => {
            await this.searchRides();
        });
    }

    async searchRides() {
        const date = document.getElementById('searchDate').value;
        if (!date) {
            alert('Please select a date');
            return;
        }

        const sourceLat = parseFloat(document.getElementById('passengerSourceLat').value);
        const sourceLng = parseFloat(document.getElementById('passengerSourceLng').value);
        const destLat = parseFloat(document.getElementById('passengerDestLat').value);
        const destLng = parseFloat(document.getElementById('passengerDestLng').value);

        // Optional: validate locations are selected
        // if (!sourceLat || !sourceLng || !destLat || !destLng) {
        //     alert('Please select both pickup and drop locations');
        //     return;
        // }

        try {
            const dateTime = new Date(date).toISOString();
            const rides = await api.searchRides(sourceLat || null, sourceLng || null, dateTime);
            this.displayAvailableRides(rides);
            if (window.mapsManager) {
                window.mapsManager.showRidesOnMap(rides);
            }
        } catch (error) {
            alert('Error searching rides: ' + error.message);
        }
    }

    displayRiderRides(rides) {
        const container = document.getElementById('rider-rides-list');
        if (!container) return;

        if (rides.length === 0) {
            container.innerHTML = '<p>No rides created yet. Create your first ride!</p>';
            return;
        }

        container.innerHTML = rides.map(ride => this.createRideCard(ride, true)).join('');
        
        // Add event listeners to ride cards
        container.querySelectorAll('.ride-card').forEach((card, index) => {
            card.addEventListener('click', () => {
                this.showRideDetails(rides[index]);
            });
        });
    }

    displayAvailableRides(rides) {
        const container = document.getElementById('available-rides-list');
        if (!container) return;

        if (rides.length === 0) {
            container.innerHTML = '<p>No rides available for the selected date.</p>';
            return;
        }

        container.innerHTML = rides.map(ride => this.createRideCard(ride, false)).join('');
        
        // Add event listeners
        container.querySelectorAll('.ride-card').forEach((card, index) => {
            card.addEventListener('click', () => {
                this.showRideDetails(rides[index]);
            });
        });
    }

    createRideCard(ride, isRider) {
        const statusClass = `status-${ride.status.toLowerCase()}`;
        const date = new Date(ride.dateTime).toLocaleString();
        
        return `
            <div class="ride-card">
                <div class="ride-card-header">
                    <h3>${ride.rider?.name || 'Rider'}</h3>
                    <span class="ride-status ${statusClass}">${ride.status}</span>
                </div>
                <div class="ride-info">
                    <i class="fas fa-map-marker-alt"></i>
                    <span>${ride.sourceAddress || 'Source'}</span>
                </div>
                <div class="ride-info">
                    <i class="fas fa-flag"></i>
                    <span>${ride.destAddress || 'Destination'}</span>
                </div>
                <div class="ride-info">
                    <i class="fas fa-calendar"></i>
                    <span>${date}</span>
                </div>
                <div class="ride-info">
                    <i class="fas fa-rupee-sign"></i>
                    <span>₹${ride.price}</span>
                </div>
                ${!isRider ? `
                    <div class="ride-actions">
                        <button class="btn btn-primary" onclick="event.stopPropagation(); window.app.bookRide(${ride.id})">
                            Book Ride
                        </button>
                    </div>
                ` : `
                    <div class="ride-actions">
                        ${ride.status === 'CREATED' || ride.status === 'BOOKED' ? `
                            <button class="btn btn-primary" onclick="event.stopPropagation(); window.app.startRide(${ride.id})">
                                Start Ride
                            </button>
                        ` : ''}
                        ${ride.status === 'ONGOING' ? `
                            <button class="btn btn-danger" onclick="event.stopPropagation(); window.app.endRide(${ride.id})">
                                End Ride
                            </button>
                        ` : ''}
                    </div>
                `}
            </div>
        `;
    }

    showCreateRideModal() {
        document.getElementById('createRideModal').classList.remove('hidden');
        
        // Reset form
        document.getElementById('createRideForm')?.reset();
        document.getElementById('sourceLat').value = '';
        document.getElementById('sourceLng').value = '';
        document.getElementById('destLat').value = '';
        document.getElementById('destLng').value = '';
        document.getElementById('createRideStatus').textContent = '';
        
        // Initialize create ride map (uses big map)
        if (window.mapsManager) {
            setTimeout(() => {
                window.mapsManager.initCreateRideMap();
                // Setup address autocomplete
                window.mapsManager.setupAddressSearchForCreateRide();
            }, 300);
        }
    }

    async handleCreateRide() {
        const rideData = {
            sourceLat: parseFloat(document.getElementById('sourceLat').value),
            sourceLng: parseFloat(document.getElementById('sourceLng').value),
            sourceAddress: document.getElementById('sourceAddress').value,
            destLat: parseFloat(document.getElementById('destLat').value),
            destLng: parseFloat(document.getElementById('destLng').value),
            destAddress: document.getElementById('destAddress').value,
            dateTime: document.getElementById('rideDateTime').value,
            price: parseFloat(document.getElementById('ridePrice').value)
        };

        // Validate
        if (!rideData.sourceLat || !rideData.sourceLng) {
            alert('Please select source location.\n\nYou can:\n1. Type an address (wait for suggestions and click one)\n2. Click "Pick on Map" button, then click on the map');
            return;
        }

        if (!rideData.destLat || !rideData.destLng) {
            alert('Please select destination location.\n\nYou can:\n1. Type an address (wait for suggestions and click one)\n2. Click "Pick on Map" button, then click on the map');
            return;
        }

        if (!rideData.dateTime) {
            alert('Please select date and time');
            return;
        }

        if (!rideData.price || rideData.price <= 0) {
            alert('Please enter a valid price');
            return;
        }

        // Convert dateTime to ISO format if needed
        if (rideData.dateTime && !rideData.dateTime.includes('T')) {
            rideData.dateTime = rideData.dateTime + ':00';
        }

        try {
            console.log('Creating ride with data:', rideData);
            const result = await api.createRide(rideData);
            console.log('Ride created successfully:', result);
            alert('Ride created successfully!');
            document.getElementById('createRideModal').classList.add('hidden');
            document.getElementById('createRideForm').reset();
            this.loadRiderDashboard();
        } catch (error) {
            console.error('Error creating ride:', error);
            alert('Error creating ride: ' + (error.message || 'Failed to connect to server. Make sure backend is running on http://localhost:8080'));
        }
    }

    async startRide(rideId) {
        try {
            const ride = await api.startRide(rideId);
            this.activeRide = ride;
            this.showActiveRideControl(ride);
            
            // Start location tracking
            if (window.firebaseManager) {
                window.firebaseManager.startLocationTracking(rideId, (location) => {
                    if (window.mapsManager) {
                        window.mapsManager.updateRiderLocation(location.lat, location.lng);
                    }
                });
            }

            // Draw route
            if (window.mapsManager && window.mapsManager.riderMap) {
                window.mapsManager.drawRoute(
                    window.mapsManager.riderMap,
                    [ride.sourceLat, ride.sourceLng],
                    [ride.destLat, ride.destLng]
                );
            }

            this.loadRiderDashboard();
        } catch (error) {
            alert('Error starting ride: ' + error.message);
        }
    }

    async handleEndRide() {
        if (!this.activeRide) return;

        // Check if reached destination
        if (window.mapsManager && window.mapsManager.isNearDestination()) {
            if (!confirm('Have you reached the destination?')) {
                return;
            }
        } else {
            if (!confirm('Are you sure you want to end the ride? Make sure you have reached the destination.')) {
                return;
            }
        }

        try {
            await api.endRide(this.activeRide.id);
            alert('Ride ended successfully!');
            this.activeRide = null;
            document.getElementById('activeRideControl').classList.add('hidden');
            
            // Stop location tracking and navigation
            if (window.firebaseManager) {
                window.firebaseManager.stopLocationTracking();
            }
            if (window.mapsManager) {
                window.mapsManager.stopNavigation();
            }

            this.loadRiderDashboard();
        } catch (error) {
            alert('Error ending ride: ' + error.message);
        }
    }

    async bookRide(rideId) {
        if (!confirm('Are you sure you want to book this ride?')) {
            return;
        }

        try {
            await api.bookRide(rideId);
            alert('Ride booked successfully!');
            this.searchRides();
        } catch (error) {
            alert('Error booking ride: ' + error.message);
        }
    }

    async showRideDetails(rideOrId) {
        try {
            // If rideOrId is a number, fetch the ride details
            let ride = rideOrId;
            if (typeof rideOrId === 'number') {
                ride = await api.getRideById(rideOrId);
            }

            const modal = document.getElementById('rideDetailsModal');
            const content = document.getElementById('rideDetailsContent');
            
            const dateTime = new Date(ride.dateTime);
            const date = dateTime.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
            const time = dateTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
            
            content.innerHTML = `
                <h2><i class="fas fa-info-circle"></i> Ride Details</h2>
                <div class="ride-details-content">
                    <div class="detail-section">
                        <h3><i class="fas fa-user"></i> Rider Information</h3>
                        <p><strong>Name:</strong> ${ride.rider?.name || 'N/A'}</p>
                        <p><strong>Rating:</strong> ${ride.rider?.rating ? ride.rider.rating.toFixed(1) + ' ⭐' : 'No ratings yet'}</p>
                        <p><strong>Phone:</strong> ${ride.rider?.phone || 'N/A'}</p>
                    </div>
                    
                    <div class="detail-section">
                        <h3><i class="fas fa-route"></i> Route</h3>
                        <p><i class="fas fa-map-marker-alt" style="color: #4CAF50;"></i> <strong>Pickup:</strong> ${ride.sourceAddress || 'Source Location'}</p>
                        <p><i class="fas fa-flag" style="color: #f44336;"></i> <strong>Drop:</strong> ${ride.destAddress || 'Destination Location'}</p>
                    </div>
                    
                    <div class="detail-section">
                        <h3><i class="fas fa-calendar-alt"></i> Schedule</h3>
                        <p><strong>Date:</strong> ${date}</p>
                        <p><strong>Time:</strong> ${time}</p>
                    </div>
                    
                    <div class="detail-section">
                        <h3><i class="fas fa-rupee-sign"></i> Pricing</h3>
                        <p style="font-size: 1.5em; color: #4CAF50; font-weight: bold;">₹${ride.price}</p>
                    </div>
                    
                    <div class="detail-section">
                        <p><strong>Status:</strong> <span class="ride-status status-${ride.status.toLowerCase()}">${ride.status}</span></p>
                    </div>
                    
                    ${this.currentUser && this.currentUser.role === 'PASSENGER' && ride.status === 'CREATED' ? `
                        <div class="detail-actions">
                            <button class="btn btn-primary" onclick="window.app.bookRide(${ride.id}); document.getElementById('rideDetailsModal').classList.add('hidden');">
                                <i class="fas fa-ticket-alt"></i> Book This Ride
                            </button>
                        </div>
                    ` : ''}
                </div>
            `;
            
            modal.classList.remove('hidden');
        } catch (error) {
            alert('Error loading ride details: ' + error.message);
        }
    }

    showActiveRideControl(ride) {
        document.getElementById('activeRideInfo').textContent = 
            `From ${ride.sourceAddress || 'Source'} to ${ride.destAddress || 'Destination'}`;
        document.getElementById('activeRideControl').classList.remove('hidden');
    }

    handleSOS() {
        alert('SOS Alert! Emergency services have been notified.');
        // In a real implementation, this would send an emergency alert
    }

    async loadMyRides() {
        // Hide all pages first
        document.querySelectorAll('.dashboard').forEach(el => el.classList.add('hidden'));
        document.getElementById('my-rides-page').classList.remove('hidden');
        
        try {
            const rides = await api.getMyRides();
            this.displayMyRides(rides);
        } catch (error) {
            console.error('Error loading rides:', error);
            document.getElementById('my-rides-list').innerHTML = '<p>Error loading rides: ' + error.message + '</p>';
        }
    }

    displayMyRides(rides) {
        const container = document.getElementById('my-rides-list');
        if (!container) return;

        if (rides.length === 0) {
            container.innerHTML = '<p class="empty-state">No rides created yet. Create your first ride!</p>';
            return;
        }

        container.innerHTML = rides.map(ride => this.createRideCardWithDelete(ride)).join('');
        
        // Add event listeners
        container.querySelectorAll('.ride-card').forEach((card, index) => {
            card.addEventListener('click', () => {
                this.showRideDetails(rides[index]);
            });
        });
    }

    createRideCardWithDelete(ride) {
        const statusClass = `status-${ride.status.toLowerCase()}`;
        const date = new Date(ride.dateTime).toLocaleString();
        
        return `
            <div class="ride-card">
                <div class="ride-card-header">
                    <h3>${ride.rider?.name || 'Rider'}</h3>
                    <span class="ride-status ${statusClass}">${ride.status}</span>
                </div>
                <div class="ride-info">
                    <i class="fas fa-map-marker-alt"></i>
                    <span>${ride.sourceAddress || 'Source'}</span>
                </div>
                <div class="ride-info">
                    <i class="fas fa-flag"></i>
                    <span>${ride.destAddress || 'Destination'}</span>
                </div>
                <div class="ride-info">
                    <i class="fas fa-calendar"></i>
                    <span>${date}</span>
                </div>
                <div class="ride-info">
                    <i class="fas fa-rupee-sign"></i>
                    <span>₹${ride.price}</span>
                </div>
                <div class="ride-actions">
                    ${ride.status === 'CREATED' || ride.status === 'BOOKED' ? `
                        <button class="btn btn-primary" onclick="event.stopPropagation(); window.app.startRide(${ride.id})">
                            Start Ride
                        </button>
                    ` : ''}
                    ${ride.status === 'ONGOING' ? `
                        <button class="btn btn-danger" onclick="event.stopPropagation(); window.app.endRide(${ride.id})">
                            End Ride
                        </button>
                    ` : ''}
                    ${ride.status === 'CREATED' ? `
                        <button class="btn btn-danger btn-sm" onclick="event.stopPropagation(); window.app.deleteRide(${ride.id})">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    ` : ''}
                </div>
            </div>
        `;
    }

    async deleteRide(rideId) {
        if (!confirm('Are you sure you want to delete this ride? This action cannot be undone.')) {
            return;
        }

        try {
            await api.deleteRide(rideId);
            alert('Ride deleted successfully!');
            this.loadMyRides();
        } catch (error) {
            alert('Error deleting ride: ' + error.message);
        }
    }

    async loadMyBookings() {
        // Hide all pages first
        document.querySelectorAll('.dashboard').forEach(el => el.classList.add('hidden'));
        document.getElementById('my-bookings-page').classList.remove('hidden');
        
        try {
            const bookings = await api.getMyBookings();
            this.displayMyBookings(bookings);
        } catch (error) {
            console.error('Error loading bookings:', error);
            document.getElementById('my-bookings-list').innerHTML = '<p>Error loading bookings: ' + error.message + '</p>';
        }
    }

    displayMyBookings(bookings) {
        const container = document.getElementById('my-bookings-list');
        if (!container) return;

        if (bookings.length === 0) {
            container.innerHTML = '<p class="empty-state">No bookings yet.</p>';
            return;
        }

        container.innerHTML = bookings.map(booking => {
            const ride = booking.ride;
            const date = new Date(ride.dateTime).toLocaleString();
            const statusClass = `status-${booking.bookingStatus.toLowerCase()}`;
            
            return `
                <div class="booking-card">
                    <div class="booking-header">
                        <h3>Ride to ${ride.destAddress || 'Destination'}</h3>
                        <span class="booking-status ${statusClass}">${booking.bookingStatus}</span>
                    </div>
                    <div class="booking-info">
                        <p><i class="fas fa-user"></i> Rider: ${ride.rider?.name || 'N/A'}</p>
                        <p><i class="fas fa-map-marker-alt"></i> From: ${ride.sourceAddress || 'Source'}</p>
                        <p><i class="fas fa-flag"></i> To: ${ride.destAddress || 'Destination'}</p>
                        <p><i class="fas fa-calendar"></i> ${date}</p>
                        <p><i class="fas fa-rupee-sign"></i> ₹${ride.price}</p>
                    </div>
                </div>
            `;
        }).join('');
    }

    async checkPendingBookings() {
        if (this.currentUser.role !== 'RIDER') return;
        
        try {
            const pendingBookings = await api.getPendingBookingsForRider();
            if (pendingBookings.length > 0) {
                this.showNotifications(pendingBookings);
            }
        } catch (error) {
            console.error('Error checking pending bookings:', error);
        }
    }

    showNotifications(bookings) {
        const panel = document.getElementById('driver-notifications');
        const list = document.getElementById('notifications-list');
        
        if (!panel || !list) return;
        
        panel.classList.remove('hidden');
        
        list.innerHTML = bookings.map(booking => {
            const ride = booking.ride;
            return `
                <div class="notification-item">
                    <div class="notification-content">
                        <h4>${booking.passenger?.name || 'Passenger'} wants to book your ride</h4>
                        <p><i class="fas fa-route"></i> ${ride.sourceAddress} → ${ride.destAddress}</p>
                        <p><i class="fas fa-rupee-sign"></i> ₹${ride.price}</p>
                    </div>
                    <div class="notification-actions">
                        <button class="btn btn-success btn-sm" onclick="window.app.acceptBooking(${booking.id})">
                            <i class="fas fa-check"></i> Accept
                        </button>
                        <button class="btn btn-danger btn-sm" onclick="window.app.rejectBooking(${booking.id})">
                            <i class="fas fa-times"></i> Reject
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    async acceptBooking(bookingId) {
        try {
            await api.acceptBooking(bookingId);
            alert('Booking accepted!');
            document.getElementById('driver-notifications').classList.add('hidden');
            this.checkPendingBookings();
            this.loadRiderDashboard();
        } catch (error) {
            alert('Error accepting booking: ' + error.message);
        }
    }

    async rejectBooking(bookingId) {
        try {
            await api.rejectBooking(bookingId);
            alert('Booking rejected.');
            document.getElementById('driver-notifications').classList.add('hidden');
            this.checkPendingBookings();
        } catch (error) {
            alert('Error rejecting booking: ' + error.message);
        }
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
    
    // Check if user is already logged in
    if (authManager.isAuthenticated()) {
        authManager.showMainApp();
    }
});








