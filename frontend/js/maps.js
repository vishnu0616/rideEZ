// Leaflet Maps Integration (OpenStreetMap - Free, No API Key Required)
class MapsManager {
    constructor() {
        this.riderMap = null;
        this.passengerMap = null;
        this.createRideMap = null; // Big map for create ride
        this.sourceMap = null;
        this.destMap = null;
        this.sourceMarker = null;
        this.destMarker = null;
        this.createRideSourceMarker = null;
        this.createRideDestMarker = null;
        this.passengerSourceMarker = null;
        this.passengerDestMarker = null;
        this.routeLayer = null;
        this.navigationRoute = null;
        this.currentLocationMarker = null;
        this.rideMarkers = [];
        this.pickingMode = null; // 'source' or 'dest' or null
        this.createRidePickingMode = null; // 'source' or 'dest' or null
        this.activeRide = null;
        this.navigationInterval = null;
        this.geocodeCache = {}; // simple in-memory cache for faster repeated lookups
    }

    initMaps() {
        // Check if Leaflet is loaded
        if (typeof L === 'undefined') {
            console.error('Leaflet library not loaded! Please check if Leaflet CSS and JS are included.');
            alert('Map library not loaded. Please refresh the page.');
            return;
        }

        console.log('Initializing maps...');
        
        // Initialize Rider Map - Always initialize even if hidden
        const riderMapEl = document.getElementById('rider-map');
        if (riderMapEl && !this.riderMap) {
            try {
                // Force container to be visible for initialization
                riderMapEl.style.display = 'block';
                riderMapEl.style.width = '100%';
                riderMapEl.style.height = '500px';
                
                this.riderMap = L.map('rider-map', {
                    zoomControl: true
                }).setView([28.6139, 77.2090], 13);
                
                // Use standard OSM tiles (most reliable)
                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    attribution: '© OpenStreetMap'
                }).addTo(this.riderMap);
                
                // Fix sizing
                setTimeout(() => {
                    if (this.riderMap) {
                        this.riderMap.invalidateSize();
                    }
                }, 200);
                
                console.log('✅ Rider map initialized successfully');
            } catch (error) {
                console.error('❌ Error initializing rider map:', error);
                alert('Error loading map: ' + error.message);
            }
        }

        // Initialize Passenger Map - Always initialize even if hidden
        const passengerMapEl = document.getElementById('passenger-map');
        if (passengerMapEl && !this.passengerMap) {
            try {
                // Force container to be visible for initialization
                passengerMapEl.style.display = 'block';
                passengerMapEl.style.width = '100%';
                passengerMapEl.style.height = '500px';
                
                this.passengerMap = L.map('passenger-map', {
                    zoomControl: true
                }).setView([28.6139, 77.2090], 13);
                
                // Use standard OSM tiles (most reliable)
                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    attribution: '© OpenStreetMap'
                }).addTo(this.passengerMap);
                
                // Add click handler for passenger map
                this.passengerMap.on('click', (e) => {
                    if (this.pickingMode === 'source') {
                        this.setPassengerSourceLocation(e.latlng.lat, e.latlng.lng);
                    } else if (this.pickingMode === 'dest') {
                        this.setPassengerDestLocation(e.latlng.lat, e.latlng.lng);
                    }
                });
                
                // Fix sizing
                setTimeout(() => {
                    if (this.passengerMap) {
                        this.passengerMap.invalidateSize();
                    }
                }, 200);
                
                console.log('✅ Passenger map initialized successfully');
            } catch (error) {
                console.error('❌ Error initializing passenger map:', error);
                alert('Error loading map: ' + error.message);
            }
        }

        // Create ride map will be initialized when modal opens

        // Get user's current location
        this.getCurrentLocation();
        
        // Setup address search functionality
        this.setupAddressSearch();
    }

    // Initialize big map for create ride (replaces small maps)
    initCreateRideMap() {
        if (typeof L === 'undefined') {
            console.error('Leaflet library not loaded!');
            return;
        }

        const mapEl = document.getElementById('create-ride-map');
        if (!mapEl) return;

        // Destroy existing map if any
        if (this.createRideMap) {
            this.createRideMap.remove();
            this.createRideMap = null;
        }

        try {
            mapEl.style.width = '100%';
            mapEl.style.height = '500px';
            mapEl.style.display = 'block';

            this.createRideMap = L.map('create-ride-map', {
                zoomControl: true,
                preferCanvas: true // Better performance
            }).setView([28.6139, 77.2090], 13);

            // Use optimized tile layer
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '© OpenStreetMap',
                maxZoom: 19
            }).addTo(this.createRideMap);

            // Click handler for selecting locations
            this.createRideMap.on('click', (e) => {
                if (this.createRidePickingMode === 'source') {
                    this.setCreateRideSourceLocation(e.latlng.lat, e.latlng.lng);
                } else if (this.createRidePickingMode === 'dest') {
                    this.setCreateRideDestLocation(e.latlng.lat, e.latlng.lng);
                }
            });

            setTimeout(() => {
                if (this.createRideMap) {
                    this.createRideMap.invalidateSize();
                }
            }, 200);

            console.log('✅ Create ride map initialized');
        } catch (error) {
            console.error('Error initializing create ride map:', error);
        }
    }

    setCreateRideSourceLocation(lat, lng) {
        document.getElementById('sourceLat').value = lat;
        document.getElementById('sourceLng').value = lng;

        if (this.createRideSourceMarker) {
            this.createRideMap.removeLayer(this.createRideSourceMarker);
        }

        this.createRideSourceMarker = L.marker([lat, lng], {
            icon: L.icon({
                iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png',
                iconSize: [25, 41],
                iconAnchor: [12, 41]
            })
        }).addTo(this.createRideMap).bindPopup('Source Location').openPopup();

        this.reverseGeocode(lat, lng, (address) => {
            document.getElementById('sourceAddress').value = address;
            document.getElementById('createRideStatus').textContent = 'Source location selected ✓';
        });

        this.createRidePickingMode = null;
        this.updateCreateRideMapMode();
        this.updateCreateRideMapView();
    }

    setCreateRideDestLocation(lat, lng) {
        document.getElementById('destLat').value = lat;
        document.getElementById('destLng').value = lng;

        if (this.createRideDestMarker) {
            this.createRideMap.removeLayer(this.createRideDestMarker);
        }

        this.createRideDestMarker = L.marker([lat, lng], {
            icon: L.icon({
                iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
                iconSize: [25, 41],
                iconAnchor: [12, 41]
            })
        }).addTo(this.createRideMap).bindPopup('Destination Location').openPopup();

        this.reverseGeocode(lat, lng, (address) => {
            document.getElementById('destAddress').value = address;
            document.getElementById('createRideStatus').textContent = 'Destination location selected ✓';
        });

        this.createRidePickingMode = null;
        this.updateCreateRideMapMode();
        this.updateCreateRideMapView();

        // Draw route if both locations are set
        if (this.createRideSourceMarker && this.createRideDestMarker) {
            this.drawRoute(
                this.createRideMap,
                [this.createRideSourceMarker.getLatLng().lat, this.createRideSourceMarker.getLatLng().lng],
                [this.createRideDestMarker.getLatLng().lat, this.createRideDestMarker.getLatLng().lng]
            );
        }
    }

    updateCreateRideMapMode() {
        const modeText = document.getElementById('mapModeText');
        if (!modeText) return;

        if (this.createRidePickingMode === 'source') {
            modeText.textContent = 'Click on map to select SOURCE location';
            modeText.style.color = '#4CAF50';
        } else if (this.createRidePickingMode === 'dest') {
            modeText.textContent = 'Click on map to select DESTINATION location';
            modeText.style.color = '#f44336';
        } else {
            modeText.textContent = 'Click on map or type address to select locations';
            modeText.style.color = '#666';
        }
    }

    updateCreateRideMapView() {
        if (this.createRideSourceMarker && this.createRideDestMarker) {
            const group = new L.featureGroup([this.createRideSourceMarker, this.createRideDestMarker]);
            this.createRideMap.fitBounds(group.getBounds().pad(0.1));
        } else if (this.createRideSourceMarker) {
            this.createRideMap.setView(this.createRideSourceMarker.getLatLng(), 15);
        } else if (this.createRideDestMarker) {
            this.createRideMap.setView(this.createRideDestMarker.getLatLng(), 15);
        }
    }

    enableCreateRidePickingMode(mode) {
        this.createRidePickingMode = mode;
        this.updateCreateRideMapMode();
        if (this.createRideMap) {
            this.createRideMap.getContainer().style.cursor = 'crosshair';
        }
    }

    setupAddressSearchForCreateRide() {
        // Setup autocomplete for source address
        const sourceInput = document.getElementById('sourceAddress');
        if (sourceInput) {
            let sourceTimeout;
            sourceInput.addEventListener('input', (e) => {
                clearTimeout(sourceTimeout);
                const query = e.target.value.trim();
                
                if (query.length < 2) {
                    this.hideSuggestions('sourceSuggestions');
                    return;
                }

                sourceTimeout = setTimeout(async () => {
                    try {
                        const results = await new Promise((resolve) => {
                            this.searchAddress(query, resolve);
                        });
                        
                        if (results && results.length > 0) {
                            this.showSearchResults(sourceInput, results, (result) => {
                                this.setCreateRideSourceLocation(
                                    parseFloat(result.lat),
                                    parseFloat(result.lon)
                                );
                                this.hideSuggestions('sourceSuggestions');
                            }, 'sourceSuggestions');
                        } else {
                            this.hideSuggestions('sourceSuggestions');
                        }
                    } catch (error) {
                        console.error('Search error:', error);
                    }
                }, 350); // shorter delay so suggestions feel more responsive
            });

            // Enable picking mode when clicking input
            sourceInput.addEventListener('focus', () => {
                this.enableCreateRidePickingMode('source');
            });
        }

        // Setup autocomplete for destination address
        const destInput = document.getElementById('destAddress');
        if (destInput) {
            let destTimeout;
            destInput.addEventListener('input', (e) => {
                clearTimeout(destTimeout);
                const query = e.target.value.trim();
                
                if (query.length < 2) {
                    this.hideSuggestions('destSuggestions');
                    return;
                }

                destTimeout = setTimeout(async () => {
                    try {
                        const results = await new Promise((resolve) => {
                            this.searchAddress(query, resolve);
                        });
                        
                        if (results && results.length > 0) {
                            this.showSearchResults(destInput, results, (result) => {
                                this.setCreateRideDestLocation(
                                    parseFloat(result.lat),
                                    parseFloat(result.lon)
                                );
                                this.hideSuggestions('destSuggestions');
                            }, 'destSuggestions');
                        } else {
                            this.hideSuggestions('destSuggestions');
                        }
                    } catch (error) {
                        console.error('Search error:', error);
                    }
                }, 350);
            });

            // Enable picking mode when clicking input
            destInput.addEventListener('focus', () => {
                this.enableCreateRidePickingMode('dest');
            });
        }
    }

    hideSuggestions(containerId) {
        const container = document.getElementById(containerId);
        if (container) {
            const suggestions = container.querySelector('.address-suggestions');
            if (suggestions) suggestions.remove();
        }
    }

    getCurrentLocation() {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition((position) => {
                const location = [position.coords.latitude, position.coords.longitude];

                if (this.riderMap) {
                    this.riderMap.setView(location, 15);
                }

                if (this.passengerMap) {
                    this.passengerMap.setView(location, 15);
                }

                if (this.sourceMap) {
                    this.sourceMap.setView(location, 15);
                    this.setSourceLocation(location[0], location[1]);
                }
            });
        }
    }

    setSourceLocation(lat, lng) {
        const sourceLatInput = document.getElementById('sourceLat');
        const sourceLngInput = document.getElementById('sourceLng');
        
        if (sourceLatInput) sourceLatInput.value = lat;
        if (sourceLngInput) sourceLngInput.value = lng;

        if (this.sourceMap) {
            if (this.sourceMarker) {
                this.sourceMap.removeLayer(this.sourceMarker);
            }

            this.sourceMarker = L.marker([lat, lng], {
                icon: L.icon({
                    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png',
                    iconSize: [25, 41],
                    iconAnchor: [12, 41],
                    popupAnchor: [1, -34]
                })
            }).addTo(this.sourceMap).bindPopup('Source').openPopup();

            this.sourceMap.setView([lat, lng], 15);
            this.sourceMap.getContainer().style.cursor = '';
        }

        this.reverseGeocode(lat, lng, (address) => {
            const sourceAddressInput = document.getElementById('sourceAddress');
            if (sourceAddressInput) sourceAddressInput.value = address;
        });
    }

    setDestLocation(lat, lng) {
        const destLatInput = document.getElementById('destLat');
        const destLngInput = document.getElementById('destLng');
        
        if (destLatInput) destLatInput.value = lat;
        if (destLngInput) destLngInput.value = lng;

        if (this.destMap) {
            if (this.destMarker) {
                this.destMap.removeLayer(this.destMarker);
            }

            this.destMarker = L.marker([lat, lng], {
                icon: L.icon({
                    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
                    iconSize: [25, 41],
                    iconAnchor: [12, 41],
                    popupAnchor: [1, -34]
                })
            }).addTo(this.destMap).bindPopup('Destination').openPopup();

            this.destMap.setView([lat, lng], 15);
            this.destMap.getContainer().style.cursor = '';
        }

        this.reverseGeocode(lat, lng, (address) => {
            const destAddressInput = document.getElementById('destAddress');
            if (destAddressInput) destAddressInput.value = address;
        });
    }

    setPassengerSourceLocation(lat, lng) {
        document.getElementById('passengerSourceLat').value = lat;
        document.getElementById('passengerSourceLng').value = lng;

        if (this.passengerSourceMarker) {
            this.passengerMap.removeLayer(this.passengerSourceMarker);
        }

        this.passengerSourceMarker = L.marker([lat, lng], {
            icon: L.icon({
                iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png',
                iconSize: [25, 41],
                iconAnchor: [12, 41],
                popupAnchor: [1, -34]
            })
        }).addTo(this.passengerMap).bindPopup('Your Pickup').openPopup();

        this.reverseGeocode(lat, lng, (address) => {
            document.getElementById('passengerSource').value = address;
        });

        this.pickingMode = null;
        this.updatePassengerMapView();
    }

    setPassengerDestLocation(lat, lng) {
        document.getElementById('passengerDestLat').value = lat;
        document.getElementById('passengerDestLng').value = lng;

        if (this.passengerDestMarker) {
            this.passengerMap.removeLayer(this.passengerDestMarker);
        }

        this.passengerDestMarker = L.marker([lat, lng], {
            icon: L.icon({
                iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
                iconSize: [25, 41],
                iconAnchor: [12, 41],
                popupAnchor: [1, -34]
            })
        }).addTo(this.passengerMap).bindPopup('Your Drop').openPopup();

        this.reverseGeocode(lat, lng, (address) => {
            document.getElementById('passengerDest').value = address;
        });

        this.pickingMode = null;
        this.updatePassengerMapView();
    }

    updatePassengerMapView() {
        if (this.passengerSourceMarker && this.passengerDestMarker) {
            const group = new L.featureGroup([this.passengerSourceMarker, this.passengerDestMarker]);
            this.passengerMap.fitBounds(group.getBounds().pad(0.1));
        }
    }

    reverseGeocode(lat, lng, callback) {
        // Using Nominatim (OpenStreetMap's geocoding service - free, biased to India for better local results)
        const url = `https://nominatim.openstreetmap.org/reverse` +
            `?format=json&lat=${lat}&lon=${lng}` +
            `&zoom=18&addressdetails=1&accept-language=en-IN`;

        fetch(url, {
            headers: {
                'User-Agent': 'RideEZ App (bike-pooling)',
            }
        })
        .then(response => response.json())
        .then(data => {
            if (data && data.display_name) {
                callback(data.display_name);
            } else {
                callback(`${lat.toFixed(6)}, ${lng.toFixed(6)}`);
            }
        })
        .catch(() => {
            callback(`${lat.toFixed(6)}, ${lng.toFixed(6)}`);
        });
    }

    // Search for address and return results - tuned for Indian locations and speed
    async searchAddress(query, callback) {
        if (!query || query.length < 2) {
            callback([]);
            return;
        }

        const normalized = query.trim().toLowerCase();
        // Use cached results if available to make repeated searches feel instant
        if (this.geocodeCache[normalized]) {
            callback(this.geocodeCache[normalized]);
            return;
        }

        try {
            // Use better search parameters for more relevant results in India
            // Bounding box roughly around India to keep results local & faster
            const indiaViewbox = '68.111,37.084,97.413,6.554'; // left,top,right,bottom
            const response = await fetch(
                `https://nominatim.openstreetmap.org/search` +
                `?format=json` +
                `&q=${encodeURIComponent(query)}` +
                `&limit=10` +
                `&addressdetails=1` +
                `&extratags=1` +
                `&namedetails=1` +
                `&countrycodes=in` +          // bias strongly to India
                `&viewbox=${indiaViewbox}` +  // keep results within India bounds
                `&bounded=1`,
                {
                    headers: {
                        'User-Agent': 'RideEZ App (bike-pooling)',
                        'Accept-Language': 'en-IN,en;q=0.8'
                    }
                }
            );
            
            if (!response.ok) {
                throw new Error('Search failed');
            }
            
            const data = await response.json();
            
            // Sort results by importance (higher is better) and relevance
            const sortedData = (data || []).sort((a, b) => {
                const importanceA = parseFloat(a.importance || 0);
                const importanceB = parseFloat(b.importance || 0);
                return importanceB - importanceA;
            });

            // Cache results for this query to speed up subsequent lookups
            this.geocodeCache[normalized] = sortedData;
            callback(sortedData);
        } catch (error) {
            console.error('Geocoding error:', error);
            callback([]);
        }
    }

    showSearchResults(input, results, onSelect, containerId) {
        // Get container for suggestions
        let container;
        if (containerId) {
            container = document.getElementById(containerId);
        } else {
            container = input.parentElement;
        }
        
        // Remove existing dropdown
        const existing = container.querySelector('.address-suggestions');
        if (existing) existing.remove();

        if (results.length === 0) {
            // Show "No results" message
            const noResults = document.createElement('div');
            noResults.className = 'address-suggestions';
            noResults.style.cssText = `
                position: absolute;
                z-index: 1000;
                background: white;
                border: 1px solid #ddd;
                border-radius: 4px;
                padding: 10px;
                width: 100%;
                box-shadow: 0 2px 10px rgba(0,0,0,0.1);
                margin-top: 2px;
                color: #666;
            `;
            noResults.textContent = 'No results found. Try a different search term.';
            input.parentElement.style.position = 'relative';
            input.parentElement.appendChild(noResults);
            setTimeout(() => noResults.remove(), 3000);
            return;
        }

        // Create dropdown with better styling
        const dropdown = document.createElement('div');
        dropdown.className = 'address-suggestions';
        dropdown.style.cssText = `
            position: absolute;
            z-index: 1000;
            background: white;
            border: 1px solid #ddd;
            border-radius: 8px;
            max-height: 300px;
            overflow-y: auto;
            width: 100%;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            margin-top: 2px;
        `;

        results.forEach((result, index) => {
            const item = document.createElement('div');
            item.style.cssText = `
                padding: 12px 15px;
                cursor: pointer;
                border-bottom: ${index < results.length - 1 ? '1px solid #eee' : 'none'};
                transition: background 0.2s;
            `;
            
            // Create better display format
            const name = result.display_name || result.name || 'Unknown location';
            const parts = name.split(',');
            const mainName = parts[0] || name;
            const details = parts.slice(1, 3).join(', ').trim();
            
            item.innerHTML = `
                <div style="font-weight: 600; color: #333; margin-bottom: 4px;">${mainName}</div>
                ${details ? `<div style="font-size: 0.85em; color: #666;">${details}</div>` : ''}
            `;
            
            item.addEventListener('mouseenter', () => {
                item.style.background = '#f0f7ff';
            });
            item.addEventListener('mouseleave', () => {
                item.style.background = 'white';
            });
            item.addEventListener('click', () => {
                onSelect(result);
                dropdown.remove();
            });
            dropdown.appendChild(item);
        });

        // Position dropdown
        input.parentElement.style.position = 'relative';
        input.parentElement.appendChild(dropdown);

        // Close on outside click
        setTimeout(() => {
            const closeDropdown = (e) => {
                if (!input.parentElement.contains(e.target) && !dropdown.contains(e.target)) {
                    dropdown.remove();
                    document.removeEventListener('click', closeDropdown);
                }
            };
            document.addEventListener('click', closeDropdown);
        }, 100);
    }

    drawRoute(map, origin, destination) {
        // Remove existing route
        if (this.routeLayer) {
            map.removeLayer(this.routeLayer);
        }

        // Draw polyline between points
        this.routeLayer = L.polyline([origin, destination], {
            color: '#4CAF50',
            weight: 4,
            opacity: 0.7
        }).addTo(map);

        // Fit map to show both points
        const group = new L.featureGroup([
            L.marker(origin),
            L.marker(destination)
        ]);
        map.fitBounds(group.getBounds().pad(0.1));
    }

    showRidesOnMap(rides) {
        if (!this.passengerMap) return;

        // Clear existing markers
        this.rideMarkers.forEach(marker => this.passengerMap.removeLayer(marker));
        this.rideMarkers = [];

        rides.forEach(ride => {
            const marker = L.marker([ride.sourceLat, ride.sourceLng], {
                icon: L.icon({
                    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-blue.png',
                    iconSize: [25, 41],
                    iconAnchor: [12, 41],
                    popupAnchor: [1, -34]
                })
            }).addTo(this.passengerMap);

            const dateTime = new Date(ride.dateTime);
            const date = dateTime.toLocaleDateString();
            const time = dateTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
            
            const popupContent = `
                <div style="text-align: center; min-width: 150px;">
                    <strong>${ride.rider?.name || 'Rider'}</strong><br>
                    <div style="color: #4CAF50; font-size: 1.2em; font-weight: bold; margin: 5px 0;">₹${ride.price}</div>
                    <small>${date} at ${time}</small><br>
                    <button onclick="window.app.showRideDetails(${ride.id})" class="btn btn-sm btn-primary" style="margin-top: 5px; padding: 5px 10px; font-size: 12px;">View Details</button>
                </div>
            `;
            
            marker.bindPopup(popupContent);
            marker.on('click', () => {
                if (window.app) {
                    window.app.showRideDetails(ride);
                }
            });

            this.rideMarkers.push(marker);
        });

        // Fit map to show all markers
        if (this.rideMarkers.length > 0) {
            const group = new L.featureGroup(this.rideMarkers);
            this.passengerMap.fitBounds(group.getBounds().pad(0.1));
        }
    }

    updateRiderLocation(lat, lng) {
        if (!this.riderMap) return;

        if (this.currentLocationMarker) {
            this.currentLocationMarker.setLatLng([lat, lng]);
        } else {
            this.currentLocationMarker = L.marker([lat, lng], {
                icon: L.icon({
                    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-orange.png',
                    iconSize: [25, 41],
                    iconAnchor: [12, 41],
                    popupAnchor: [1, -34]
                })
            }).addTo(this.riderMap).bindPopup('Your Location');
        }

        // Keep current location in view during navigation
        if (this.activeRide) {
            this.riderMap.setView([lat, lng], 15);
        }
    }

    enablePickingMode(type) {
        this.pickingMode = type;
        if (this.passengerMap) {
            this.passengerMap.getContainer().style.cursor = 'crosshair';
        }
    }

    disablePickingMode() {
        this.pickingMode = null;
        if (this.passengerMap) {
            this.passengerMap.getContainer().style.cursor = '';
        }
    }

    // Navigation functions
    startNavigation(ride) {
        this.activeRide = ride;
        
        if (!this.riderMap) return;

        // Draw route
        this.drawRoute(
            this.riderMap,
            [ride.sourceLat, ride.sourceLng],
            [ride.destLat, ride.destLng]
        );

        // Add destination marker
        if (this.destMarker) {
            this.riderMap.removeLayer(this.destMarker);
        }
        this.destMarker = L.marker([ride.destLat, ride.destLng], {
            icon: L.icon({
                iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
                iconSize: [30, 46],
                iconAnchor: [15, 46]
            })
        }).addTo(this.riderMap).bindPopup('Destination').openPopup();

        // Add source marker
        if (this.sourceMarker) {
            this.riderMap.removeLayer(this.sourceMarker);
        }
        this.sourceMarker = L.marker([ride.sourceLat, ride.sourceLng], {
            icon: L.icon({
                iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png',
                iconSize: [30, 46],
                iconAnchor: [15, 46]
            })
        }).addTo(this.riderMap).bindPopup('Source');

        // Fit bounds to show route
        const group = new L.featureGroup([this.sourceMarker, this.destMarker]);
        this.riderMap.fitBounds(group.getBounds().pad(0.1));

        console.log('Navigation started');
    }

    stopNavigation() {
        this.activeRide = null;
        if (this.navigationInterval) {
            clearInterval(this.navigationInterval);
            this.navigationInterval = null;
        }
        console.log('Navigation stopped');
    }

    isNearDestination() {
        if (!this.activeRide || !this.riderLocationMarker) {
            return false;
        }

        const currentLat = this.riderLocationMarker.getLatLng().lat;
        const currentLng = this.riderLocationMarker.getLatLng().lng;
        const destLat = this.activeRide.destLat;
        const destLng = this.activeRide.destLng;

        // Calculate distance in kilometers using Haversine formula
        const R = 6371; // Earth's radius in km
        const dLat = (destLat - currentLat) * Math.PI / 180;
        const dLng = (destLng - currentLng) * Math.PI / 180;
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                  Math.cos(currentLat * Math.PI / 180) * Math.cos(destLat * Math.PI / 180) *
                  Math.sin(dLng / 2) * Math.sin(dLng / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        const distance = R * c;

        // Consider within 100 meters as "near destination"
        return distance < 0.1;
    }

    setupAddressSearch() {
        // Setup autocomplete for source address (create ride)
        const sourceInput = document.getElementById('sourceAddress');
        const destInput = document.getElementById('destAddress');
        const passengerSourceInput = document.getElementById('passengerSource');
        const passengerDestInput = document.getElementById('passengerDest');

        // Source address search (create ride)
        if (sourceInput) {
            let sourceTimeout;
            let sourceSearchInProgress = false;
            
            sourceInput.addEventListener('input', (e) => {
                clearTimeout(sourceTimeout);
                const query = e.target.value.trim();
                
                if (query.length < 2) {
                    const existing = sourceInput.parentElement.querySelector('.address-suggestions');
                    if (existing) existing.remove();
                    return;
                }

                if (sourceSearchInProgress) return;
                sourceSearchInProgress = true;

                sourceTimeout = setTimeout(async () => {
                    try {
                        const results = await new Promise((resolve) => {
                            this.searchAddress(query, resolve);
                        });
                        
                        if (results && results.length > 0) {
                            this.showSearchResults(sourceInput, results, (result) => {
                                this.setSourceLocation(parseFloat(result.lat), parseFloat(result.lon));
                                sourceInput.value = result.display_name;
                                if (this.sourceMap) {
                                    this.sourceMap.setView([parseFloat(result.lat), parseFloat(result.lon)], 15);
                                }
                            });
                        } else {
                            const existing = sourceInput.parentElement.querySelector('.address-suggestions');
                            if (existing) existing.remove();
                        }
                    } catch (error) {
                        console.error('Search error:', error);
                    } finally {
                        sourceSearchInProgress = false;
                    }
                }, 400); // faster suggestions while typing
            });
        }

        // Destination address search (create ride)
        if (destInput) {
            let destTimeout;
            let destSearchInProgress = false;
            
            destInput.addEventListener('input', (e) => {
                clearTimeout(destTimeout);
                const query = e.target.value.trim();
                
                if (query.length < 2) {
                    const existing = destInput.parentElement.querySelector('.address-suggestions');
                    if (existing) existing.remove();
                    return;
                }

                if (destSearchInProgress) return;
                destSearchInProgress = true;

                destTimeout = setTimeout(async () => {
                    try {
                        const results = await new Promise((resolve) => {
                            this.searchAddress(query, resolve);
                        });
                        
                        if (results && results.length > 0) {
                            this.showSearchResults(destInput, results, (result) => {
                                this.setDestLocation(parseFloat(result.lat), parseFloat(result.lon));
                                destInput.value = result.display_name;
                                if (this.destMap) {
                                    this.destMap.setView([parseFloat(result.lat), parseFloat(result.lon)], 15);
                                }
                            });
                        } else {
                            const existing = destInput.parentElement.querySelector('.address-suggestions');
                            if (existing) existing.remove();
                        }
                    } catch (error) {
                        console.error('Search error:', error);
                    } finally {
                        destSearchInProgress = false;
                    }
                }, 400);
            });
        }

        // Passenger source search
        if (passengerSourceInput) {
            let passengerSourceTimeout;
            let passengerSourceSearchInProgress = false;
            
            passengerSourceInput.addEventListener('input', (e) => {
                clearTimeout(passengerSourceTimeout);
                const query = e.target.value.trim();
                
                if (query.length < 2) {
                    const existing = passengerSourceInput.parentElement.querySelector('.address-suggestions');
                    if (existing) existing.remove();
                    return;
                }

                if (passengerSourceSearchInProgress) return;
                passengerSourceSearchInProgress = true;

                passengerSourceTimeout = setTimeout(async () => {
                    try {
                        const results = await new Promise((resolve) => {
                            this.searchAddress(query, resolve);
                        });
                        
                        if (results && results.length > 0) {
                            this.showSearchResults(passengerSourceInput, results, (result) => {
                                this.setPassengerSourceLocation(parseFloat(result.lat), parseFloat(result.lon));
                                passengerSourceInput.value = result.display_name;
                                if (this.passengerMap) {
                                    this.passengerMap.setView([parseFloat(result.lat), parseFloat(result.lon)], 15);
                                }
                            });
                        } else {
                            const existing = passengerSourceInput.parentElement.querySelector('.address-suggestions');
                            if (existing) existing.remove();
                        }
                    } catch (error) {
                        console.error('Search error:', error);
                    } finally {
                        passengerSourceSearchInProgress = false;
                    }
                }, 400);
            });
        }

        // Passenger destination search
        if (passengerDestInput) {
            let passengerDestTimeout;
            let passengerDestSearchInProgress = false;
            
            passengerDestInput.addEventListener('input', (e) => {
                clearTimeout(passengerDestTimeout);
                const query = e.target.value.trim();
                
                if (query.length < 2) {
                    const existing = passengerDestInput.parentElement.querySelector('.address-suggestions');
                    if (existing) existing.remove();
                    return;
                }

                if (passengerDestSearchInProgress) return;
                passengerDestSearchInProgress = true;

                passengerDestTimeout = setTimeout(async () => {
                    try {
                        const results = await new Promise((resolve) => {
                            this.searchAddress(query, resolve);
                        });
                        
                        if (results && results.length > 0) {
                            this.showSearchResults(passengerDestInput, results, (result) => {
                                this.setPassengerDestLocation(parseFloat(result.lat), parseFloat(result.lon));
                                passengerDestInput.value = result.display_name;
                                if (this.passengerMap) {
                                    this.passengerMap.setView([parseFloat(result.lat), parseFloat(result.lon)], 15);
                                }
                            });
                        } else {
                            const existing = passengerDestInput.parentElement.querySelector('.address-suggestions');
                            if (existing) existing.remove();
                        }
                    } catch (error) {
                        console.error('Search error:', error);
                    } finally {
                        passengerDestSearchInProgress = false;
                    }
                }, 400);
            });
        }
    }
}

const mapsManager = new MapsManager();
window.mapsManager = mapsManager;
