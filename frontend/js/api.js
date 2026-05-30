// API Service
class ApiService {
    constructor(baseUrl) {
        this.baseUrl = baseUrl;
    }

    async request(endpoint, options = {}) {
        const url = `${this.baseUrl}${endpoint}`;
        const token = localStorage.getItem('token');

        const config = {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...(token && { 'Authorization': `Bearer ${token}` }),
                ...options.headers
            }
        };

        try {
            console.log('Making request to:', url, 'with config:', config);
            const response = await fetch(url, config);
            
            // Check if response has content
            let data;
            const contentType = response.headers.get('content-type');
            if (contentType && contentType.includes('application/json')) {
                data = await response.json();
            } else {
                const text = await response.text();
                console.error('Non-JSON response:', text);
                throw new Error('Server returned non-JSON response');
            }
            
            if (!response.ok) {
                throw new Error(data.error || `Request failed with status ${response.status}`);
            }
            
            return data;
        } catch (error) {
            console.error('API Error:', error);
            if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
                throw new Error('Cannot connect to backend server. Please ensure the backend is running on http://localhost:8080');
            }
            throw error;
        }
    }

    // Auth APIs
    async register(userData) {
        return this.request('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
    }

    async login(credentials) {
        return this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify(credentials)
        });
    }

    // Ride APIs
    async createRide(rideData) {
        return this.request('/rides/create', {
            method: 'POST',
            body: JSON.stringify(rideData)
        });
    }

    async searchRides(sourceLat, sourceLng, dateTime) {
        const params = new URLSearchParams();
        if (sourceLat) params.append('sourceLat', sourceLat);
        if (sourceLng) params.append('sourceLng', sourceLng);
        params.append('dateTime', dateTime);
        return this.request(`/rides/search?${params.toString()}`);
    }

    async getMyRides() {
        return this.request('/rides/my-rides');
    }

    async getRideById(id) {
        return this.request(`/rides/${id}`);
    }

    async startRide(id) {
        return this.request(`/rides/${id}/start`, { method: 'POST' });
    }

    async endRide(id) {
        return this.request(`/rides/${id}/end`, { method: 'POST' });
    }

    // Booking APIs
    async bookRide(rideId) {
        return this.request(`/bookings/book/${rideId}`, { method: 'POST' });
    }

    async getMyBookings() {
        return this.request('/bookings/my-bookings');
    }

    // Rating APIs
    async addRating(ratingData) {
        return this.request('/ratings/add', {
            method: 'POST',
            body: JSON.stringify(ratingData)
        });
    }

    // Delete Ride
    async deleteRide(rideId) {
        return this.request(`/rides/${rideId}`, { method: 'DELETE' });
    }

    // Booking Management
    async getPendingBookingsForRider() {
        return this.request('/bookings/pending-for-rider');
    }

    async acceptBooking(bookingId) {
        return this.request(`/bookings/${bookingId}/accept`, { method: 'POST' });
    }

    async rejectBooking(bookingId) {
        return this.request(`/bookings/${bookingId}/reject`, { method: 'POST' });
    }
}

const api = new ApiService(CONFIG.API_BASE_URL);








