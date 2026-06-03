const API_URL = '/api'; // Deployment ready relative path

class App {
    constructor() {
        this.map = new TrackingMap('map');
        this.sessionId = null;
        this.pollInterval = null;
        this.routeData = null;
        this.isRouteHidden = false;
        this.destinationAnnounced = false;
        
        this.villagesList = []; // Holds bilingual data array

        this.initElements();
        this.bindEvents();
        this.loadVillages();
        this.applyLanguageSelection();
    }

    initElements() {
        this.fromSelect = document.getElementById('fromVillage');
        this.toSelect = document.getElementById('toVillage');
        this.findRouteBtn = document.getElementById('findRouteBtn');
        
        this.controlsPanel = document.getElementById('controlsPanel');
        this.statusPanel = document.getElementById('statusPanel');
        
        this.startBtn = document.getElementById('startTrackBtn');
        this.stopBtn = document.getElementById('stopTrackBtn');
        this.centerBtn = document.getElementById('centerBusBtn');
        this.hideRouteBtn = document.getElementById('hideRouteBtn');
        this.resetBtn = document.getElementById('resetMapBtn');
        
        this.langToggle = document.getElementById('langToggle');
        this.langText = document.getElementById('langText');
        
        this.busIdValue = document.getElementById('busIdValue');
        this.statusValue = document.getElementById('statusValue');
        this.etaValue = document.getElementById('etaValue');
        this.distValue = document.getElementById('distValue');
        this.speedValue = document.getElementById('speedValue');
        
        this.micBtn = document.getElementById('micBtn');
        this.micIcon = document.getElementById('micIcon');
        
        // Make panels draggable
        this.makeDraggable(document.querySelector('.header-panel'), document.querySelector('.header-panel'));
        this.makeDraggable(this.controlsPanel, this.controlsPanel);
        this.makeDraggable(this.statusPanel, this.statusPanel);
    }
    
    makeDraggable(elementTitle, elementContainer) {
        if (!elementTitle || !elementContainer) return;
        let isDragging = false;
        let startX, startY, initialX, initialY;

        const dragStart = (e) => {
            if (e.target.tagName.toLowerCase() === 'button' || e.target.tagName.toLowerCase() === 'select' || e.target.closest('.btn')) {
                return;
            }
            const touch = e.type === 'touchstart' ? e.touches[0] : e;
            isDragging = true;
            startX = touch.clientX;
            startY = touch.clientY;
            const rect = elementContainer.getBoundingClientRect();
            initialX = rect.left;
            initialY = rect.top;
            elementContainer.style.cursor = "grabbing";
        };

        const dragMove = (e) => {
            if (!isDragging) return;
            e.preventDefault();
            const touch = e.type === 'touchmove' ? e.touches[0] : e;
            const dx = touch.clientX - startX;
            const dy = touch.clientY - startY;
            elementContainer.style.left = `${initialX + dx}px`;
            elementContainer.style.top = `${initialY + dy}px`;
            elementContainer.style.bottom = "auto";
            elementContainer.style.right = "auto";
            elementContainer.style.transform = "none";
        };

        const dragEnd = () => {
            if(isDragging) {
                isDragging = false;
                elementContainer.style.cursor = "grab";
            }
        };

        elementTitle.addEventListener('mousedown', dragStart);
        elementTitle.addEventListener('touchstart', dragStart, {passive: false});
        document.addEventListener('mousemove', dragMove);
        document.addEventListener('touchmove', dragMove, {passive: false});
        document.addEventListener('mouseup', dragEnd);
        document.addEventListener('touchend', dragEnd);
    }

    applyLanguageSelection() {
        const lang = window.voice.currentLang;
        this.langText.textContent = lang;
        
        // Update all elements with data-i18n
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if(Dictionary[lang] && Dictionary[lang][key]) {
                el.textContent = Dictionary[lang][key];
            }
        });

        // Repopulate selects
        if(this.villagesList.length > 0) {
            this.populateDropdowns();
        }
        
        // Update live status texts if active
        if (this.sessionId && this.lastStatusData) {
            this.updateStatusUI(this.lastStatusData);
        }
    }

    onLanguageChange(language) {
        if (language === 'TE') {
            window.voice.triggerTeluguVoice();
        } else {
            window.voice.triggerEnglishVoice();
        }

        // Just stop any active listening when language changes
        if (this.recognition) {
            this.recognition.stop();
        }
    }

    bindEvents() {
        // Universal voice click listener
        document.querySelectorAll('.btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const key = btn.getAttribute('data-speak');
                // HIDE_ROUTE, CENTER_BUS, RESET handle their own dynamic speech now
                if (key === 'HIDE_ROUTE' || key === 'CENTER_BUS' || key === 'RESET') return;
                
                if (key && key !== "Language Switch") {
                    const txt = Dictionary[window.voice.currentLang][key] || key;
                    if (txt) {
                        window.voice.speakDirectText(txt);
                    }
                }
            });
        });

        this.findRouteBtn.addEventListener('click', () => this.handleFindRoute());
        this.startBtn.addEventListener('click', () => this.handleStartTracking());
        this.stopBtn.addEventListener('click', () => this.handleStopTracking());
        this.centerBtn.addEventListener('click', () => this.handleCenterBus());
        this.hideRouteBtn.addEventListener('click', () => this.handleHideRoute());
        this.resetBtn.addEventListener('click', () => this.handleReset());
        
        this.langToggle.addEventListener('click', () => {
            const newLang = window.voice.currentLang === 'EN' ? 'TE' : 'EN';
            window.voice.setLanguage(newLang);
            this.applyLanguageSelection();
            
            this.onLanguageChange(newLang);
        });
        
        // Voice Recognition Init
        if (window.VoiceRecognition) {
            this.recognition = new window.VoiceRecognition((cmd, text, payload) => this.handleVoiceCommand(cmd, text, payload));
            if(this.recognition.recognition) {
                this.recognition.recognition.addEventListener('end', () => {
                    // Only update UI if we explicitly stopped it
                    if (this.recognition.isExplicitlyStopped) {
                        this.micBtn.classList.remove('listening');
                    }
                });
            }
        }
        
        this.micBtn.addEventListener('click', () => {
            if (this.recognition) {
                if (this.micBtn.classList.contains('listening')) {
                    this.recognition.stop();
                    window.voice.speakDirectText(window.voice.currentLang === 'TE' ? "వాయిస్ ఆపబడింది" : "Voice assistant stopped");
                } else {
                    this.micBtn.classList.add('listening');
                    window.voice.speakDirectText(window.voice.currentLang === 'TE' ? "నేను వింటున్నాను" : "Listening");
                    setTimeout(() => {
                        this.recognition.start(window.voice.currentLang);
                    }, 800);
                }
            } else {
                window.voice.speakDirectText(window.voice.currentLang === 'TE' ? "వాయిస్ సపోర్ట్ లేదు" : "Voice not supported");
            }
        });
    }
    
    handleVoiceCommand(command, text, payload) {
        if (command === 'START_TRACKING') {
            this.handleStartTracking();
        } else if (command === 'STOP_TRACKING') {
            this.handleStopTracking();
        } else if (command === 'CENTER_BUS') {
            this.handleCenterBus();
        } else if (command === 'HIDE_ROUTE') {
            this.handleHideRoute(true); 
        } else if (command === 'UNHIDE_ROUTE' || command === 'SHOW_ROUTE') {
            if (this.isRouteHidden) {
                this.handleHideRoute(false); 
            } else if (command === 'SHOW_ROUTE' && !this.routeData && this.fromSelect.value && this.toSelect.value) {
                this.handleFindRoute();
            } else if (command === 'SHOW_ROUTE' && this.routeData) {
                this.handleCenterBus();
            } else if (command === 'UNHIDE_ROUTE' && !this.routeData) {
                this.handleHideRoute(false); // This will trigger the "Please select a route first" feedback
            }
        } else if (command === 'RESET_MAP') {
            this.handleReset();
        } else if (command === 'BUS_LOCATION') {
            if (this.lastStatusData && this.lastStatusData.status === 'On Route') {
                const dist = this.lastStatusData.remaining_distance_km;
                const txt = window.voice.currentLang === 'TE' 
                    ? `బస్సు ${dist} కిలోమీటర్ల దూరంలో ఉంది` 
                    : `The bus is ${dist} kilometers away.`;
                window.voice.speakDirectText(txt);
            } else {
                 window.voice.speakDirectText(window.voice.currentLang === 'TE' ? "బస్సు ప్రయాణంలో లేదు" : "Bus is not on route");
            }
        } else if (command === 'ETA') {
             if (this.lastStatusData && this.lastStatusData.status === 'On Route') {
                const eta = this.lastStatusData.eta;
                const txt = window.voice.currentLang === 'TE' 
                    ? `బస్సు ${eta} నిమిషాల్లో చేరుకుంటుంది` 
                    : `The bus will arrive in ${eta} minutes.`;
                window.voice.speakDirectText(txt);
            } else {
                window.voice.speakDirectText(window.voice.currentLang === 'TE' ? "సమయం అందుబాటులో లేదు" : "Time not available");
            }
        } else if (command === 'ROUTE') {
            if (payload && payload.from && payload.to) {
                this.fromSelect.value = payload.from.id;
                this.toSelect.value = payload.to.id;
                this.handleFindRoute();
            } else {
                 window.voice.speakDirectText(window.voice.currentLang === 'TE' ? "గ్రామాలు కనుగొనబడలేదు" : "Could not find the villages");
            }
        }
    }

    async loadVillages() {
        try {
            const res = await fetch(`${API_URL}/villages`);
            this.villagesList = await res.json();
            
            if (window.CommandHandler) {
                if (!this.commandHandler) {
                    this.commandHandler = new window.CommandHandler(this.villagesList);
                } else {
                    this.commandHandler.setVillagesList(this.villagesList);
                }
            }

            // Add initial empty options
            this.populateDropdowns();
        } catch (error) {
            console.error('Failed to load villages', error);
        }
    }

    populateDropdowns() {
        // Preserve selections
        const fromVal = this.fromSelect.value;
        const toVal = this.toSelect.value;

        this.fromSelect.innerHTML = `<option value="">${Dictionary[window.voice.currentLang]['FROM_LABEL']}</option>`;
        this.toSelect.innerHTML = `<option value="">${Dictionary[window.voice.currentLang]['TO_LABEL']}</option>`;

        this.villagesList.forEach(v => {
            const name = window.voice.currentLang === 'TE' ? v.name_te : v.name_en;
            
            const opt1 = document.createElement('option');
            opt1.value = v.id;
            opt1.textContent = name;
            
            const opt2 = document.createElement('option');
            opt2.value = v.id;
            opt2.textContent = name;
            
            this.fromSelect.appendChild(opt1);
            this.toSelect.appendChild(opt2);
        });

        if (fromVal) this.fromSelect.value = fromVal;
        if (toVal) this.toSelect.value = toVal;
    }

    async handleFindRoute() {
        const fromId = this.fromSelect.value;
        const toId = this.toSelect.value;
        const lang = window.voice.currentLang;
        
        if (!fromId || !toId) {
            const txt = Dictionary[lang]['ROUTE_SHOW_UNSELECTED_FINAL'] || (lang === 'TE' ? "దయచేసి ప్రారంభ స్థలం మరియు గమ్యస్థానాన్ని ఎంచుకోండి." : "Please select both starting and destination locations.");
            window.voice.speakDirectText(txt);
            return;
        }

        if (fromId === toId) return;
        
        try {
            // Clear all previous speech/assigned messages immediately
            if (window.speechSynthesis) window.speechSynthesis.cancel();

            const res = await fetch(`${API_URL}/route`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ from_id: fromId, to_id: toId })
            });
            const data = await res.json();
            this.routeData = data;
            
            const fromName = lang === 'TE' ? data.from.name_te : data.from.name_en;
            const toName = lang === 'TE' ? data.to.name_te : data.to.name_en;

            this.destinationAnnounced = false;
            
            // ZERO-DEVIATION STRICT VOICE RESPONSE
            const successTemplate = Dictionary[lang]['ROUTE_SHOW_SUCCESS_FINAL'] || (lang === 'TE' ? "[FROM] నుండి [TO] కు మార్గం కనిపించబడింది." : "[FROM] to [TO] route shown.");
            const teVoiceStr = successTemplate.replace('[FROM]', fromName).replace('[TO]', toName);
            window.voice.speakDirectText(teVoiceStr);

            this.map.drawRoute(data.route, {lat: data.from.lat, lon: data.from.lon, name: fromName}, {lat: data.to.lat, lon: data.to.lon, name: toName});
            this.controlsPanel.style.display = 'flex';
            this.statusPanel.style.display = 'none';

            // Start route tracking automatically
            await this.handleStartTracking();
        } catch (error) {
            console.error('Route error', error);
        }
    }

    async handleStartTracking() {
        if (!this.routeData) return;
        
        try {
            const res = await fetch(`${API_URL}/tracking/start`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ route: this.routeData.route })
            });
            const data = await res.json();
            this.sessionId = data.session_id;
            
            this.statusPanel.style.display = 'flex';
            this.startPolling();
        } catch (error) {
            console.error('Start track error', error);
        }
    }

    async handleStopTracking() {
        if (!this.sessionId) return;
        try {
            await fetch(`${API_URL}/tracking/stop/${this.sessionId}`, { method: 'POST' });
            this.stopPolling();
            this.statusValue.textContent = Dictionary[window.voice.currentLang]['STOPPED'];
            this.statusValue.className = "value-highlight";
            this.statusValue.style.color = "var(--danger-color)";
        } catch (error) {
            console.error(error);
        }
    }

    handleCenterBus() {
        // Clear all previous speech/assigned messages immediately
        if (window.speechSynthesis) window.speechSynthesis.cancel();
        
        const success = this.map.centerBus();
        const lang = window.voice.currentLang;
        
        if (success) {
            const txt = Dictionary[lang]['BUS_LOC_SUCCESS'] || (lang === 'TE' ? "బస్ కనిపించబడింది." : "Showing bus location.");
            window.voice.speakDirectText(txt);
        } else {
            const txt = Dictionary[lang]['BUS_LOC_FAIL'] || (lang === 'TE' ? "బస్ స్థానం అందుబాటులో లేదు. దయచేసి తరువాత ప్రయత్నించండి." : "Bus location unavailable.");
            window.voice.speakDirectText(txt);
        }
    }

    handleHideRoute(forcedState = null) {
        if (!this.routeData) {
            const lang = window.voice.currentLang;
            const txt = Dictionary[lang]['ROUTE_NOT_SELECTED'] || (lang === 'TE' ? "ముందుగా ఒక మార్గాన్ని ఎంచుకోండి" : "Please select a route first");
            window.voice.speakDirectText(txt);
            return;
        }

        if (forcedState !== null) {
            if (this.isRouteHidden === forcedState) return; // Already in that state
            this.isRouteHidden = forcedState;
        } else {
            this.isRouteHidden = !this.isRouteHidden;
        }

        this.map.hideRoute(this.isRouteHidden);
        const icon = this.hideRouteBtn.querySelector('.material-icons');
        icon.textContent = this.isRouteHidden ? 'visibility' : 'visibility_off';
        
        const txt = this.isRouteHidden ? 
            (window.voice.currentLang === 'TE' ? 'మార్గం దాచబడింది' : 'Route hidden') : 
            (window.voice.currentLang === 'TE' ? 'మార్గం కనిపించబడింది' : 'Route shown');
            
        window.voice.speakDirectText(txt);
    }

    handleReset() {
        if (this.sessionId) {
            this.handleStopTracking();
            this.statusPanel.style.display = 'none';
        }
        this.routeData = null;
        this.destinationAnnounced = false;
        this.map.reset();
        this.fromSelect.value = "";
        this.toSelect.value = "";
        this.controlsPanel.style.display = 'none';
        
        const lang = window.voice.currentLang;
        const txt = Dictionary[lang]['RESET_MSG'] || (lang === 'TE' ? "మ్యాప్ రీసెట్ చేయబడింది" : "The map has been reset");
        window.voice.speakDirectText(txt);
    }

    startPolling() {
        this.stopPolling();
        this.pollStatus(); 
        this.pollInterval = setInterval(() => this.pollStatus(), 2000); 
    }

    stopPolling() {
        if (this.pollInterval) {
            clearInterval(this.pollInterval);
            this.pollInterval = null;
        }
    }

    async pollStatus() {
        if (!this.sessionId) return;
        
        try {
            const res = await fetch(`${API_URL}/tracking/status/${this.sessionId}`);
            if (!res.ok) {
                this.stopPolling();
                return;
            }
            const status = await res.json();
            this.lastStatusData = status;
            
            this.updateStatusUI(status);
            this.map.updateBusPosition(status.position.lat, status.position.lon);
            
            // Check for next stop (less than 200m)
            if (status.remaining_distance_km <= 0.2 && status.remaining_distance_km > 0 && !this.destinationAnnounced) {
                this.destinationAnnounced = true;
                const toName = window.voice.currentLang === 'TE' ? this.routeData.to.name_te : this.routeData.to.name_en;
                if (window.voice.currentLang === 'TE') {
                    window.voice.speakDirectText(`తర్వాత స్టాప్: ${toName}, దిగడానికి సిద్ధంగా ఉండండి`);
                } else {
                    window.voice.speakDirectText(`Next stop: ${toName}`);
                }
            }
            
            if (status.status === 'Arrived' && this.pollInterval) {
                this.stopPolling();
                window.voice.speakDirectText(Dictionary[window.voice.currentLang]['ARRIVED']);
            }
        } catch (error) {
            console.error(error);
        }
    }

    updateStatusUI(status) {
        this.busIdValue.textContent = status.bus_id;
        
        let statTxt = status.status;
        if (statTxt === 'On Route' || statTxt === 'Arrived' || statTxt === 'Stopped') {
            if (statTxt === 'On Route') {
                statTxt = window.voice.currentLang === 'TE' ? 'మార్గంలో ఉంది' : 'On Route';
            } else {
                const lookup = statTxt.toUpperCase();
                statTxt = Dictionary[window.voice.currentLang][lookup] || statTxt;
            }
        }
        
        this.statusValue.textContent = statTxt;
        this.etaValue.textContent = status.eta;
        this.distValue.textContent = status.remaining_distance_km;
        this.speedValue.textContent = status.speed;
        
        if (status.status === 'Arrived') {
            this.statusValue.style.color = "var(--success-color)";
        } else {
            this.statusValue.style.color = "var(--primary-color)";
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
});
