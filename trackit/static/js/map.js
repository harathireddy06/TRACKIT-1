class TrackingMap {
    constructor(containerId) {
        this.map = L.map(containerId, { zoomControl: false }).setView([17.3850, 78.4867], 8);
        L.control.zoom({ position: 'bottomright' }).addTo(this.map);
        
        L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
            maxZoom: 19,
            attribution: '© OpenStreetMap © CARTO'
        }).addTo(this.map);
        
        this.routeLayer = null;
        this.busMarker = null;
        this.startMarker = null;
        this.endMarker = null;
        
        this.busIcon = L.divIcon({
            html: `<div style="background-color: var(--primary-color); color: white; border-radius: 50%; width: 34px; height: 34px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 6px rgba(0,0,0,0.3); border: 2px solid white; transition: all 0.3s ease;"><span class="material-icons" style="font-size: 20px;">directions_bus</span></div>`,
            className: 'custom-bus-icon',
            iconSize: [34, 34],
            iconAnchor: [17, 17]
        });
    }

    drawRoute(routePoints, startVillage, endVillage) {
        this.clearMap();
        
        const latLngs = routePoints.map(p => [p.lat, p.lon]);
        this.routeLayer = L.polyline(latLngs, {
            color: '#2563eb',
            weight: 5,
            opacity: 0.8,
            lineCap: 'round',
            lineJoin: 'round',
            dashArray: '10, 10'
        }).addTo(this.map);
        
        this.startMarker = L.marker([startVillage.lat, startVillage.lon]).bindPopup(`<b>Start:</b> ${startVillage.name}`).addTo(this.map);
        this.endMarker = L.marker([endVillage.lat, endVillage.lon]).bindPopup(`<b>End:</b> ${endVillage.name}`).addTo(this.map);
        
        this.map.fitBounds(this.routeLayer.getBounds(), {padding: [50, 50], animate: true});
    }

    calculateBearing(lat1, lon1, lat2, lon2) {
        const toRad = Math.PI / 180;
        const toDeg = 180 / Math.PI;
        
        const phi1 = lat1 * toRad;
        const phi2 = lat2 * toRad;
        const deltaLambda = (lon2 - lon1) * toRad;
        
        const y = Math.sin(deltaLambda) * Math.cos(phi2);
        const x = Math.cos(phi1) * Math.sin(phi2) -
                  Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLambda);
                  
        let bearing = Math.atan2(y, x) * toDeg;
        return (bearing + 360) % 360;
    }

    updateBusPosition(lat, lon) {
        if (!this.busMarker) {
            this.busMarker = L.marker([lat, lon], {icon: this.busIcon}).addTo(this.map);
            this.currentLat = lat;
            this.currentLon = lon;
            return;
        }

        const startLat = this.currentLat;
        const startLon = this.currentLon;
        const endLat = lat;
        const endLon = lon;
        
        if (Math.abs(startLat - endLat) < 0.000001 && Math.abs(startLon - endLon) < 0.000001) return;

        const duration = 2000;
        const startTime = performance.now();

        const animate = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            const curLat = startLat + (endLat - startLat) * progress;
            const curLon = startLon + (endLon - startLon) * progress;
            
            this.busMarker.setLatLng([curLat, curLon]);
            
            if (progress < 1) {
                this.animationFrame = requestAnimationFrame(animate);
            } else {
                this.currentLat = endLat;
                this.currentLon = endLon;
            }
        };

        if (this.animationFrame) cancelAnimationFrame(this.animationFrame);
        this.animationFrame = requestAnimationFrame(animate);
    }

    centerBus() {
        if (this.busMarker) {
            this.map.flyTo(this.busMarker.getLatLng(), 15, { duration: 1.5 });
            return true;
        }
        return false;
    }

    hideRoute(isHidden) {
        if (!this.routeLayer) return;
        if (isHidden) {
            this.routeLayer.removeFrom(this.map);
        } else {
            this.routeLayer.addTo(this.map);
        }
    }

    clearMap() {
        if (this.animationFrame) cancelAnimationFrame(this.animationFrame);
        this.currentLat = null;
        this.currentLon = null;
        if (this.routeLayer) this.routeLayer.removeFrom(this.map);
        if (this.busMarker) this.busMarker.removeFrom(this.map);
        if (this.startMarker) this.startMarker.removeFrom(this.map);
        if (this.endMarker) this.endMarker.removeFrom(this.map);
        this.routeLayer = null;
        this.busMarker = null;
    }

    reset() {
        this.clearMap();
        this.map.flyTo([17.3850, 78.4867], 8, { duration: 1.5 });
    }
}
