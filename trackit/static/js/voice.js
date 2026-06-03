const Dictionary = {
    EN: {
        APP_TITLE: "TrackIt",
        FROM_LABEL: "Select From Village",
        TO_LABEL: "Select To Village",
        SHOW_ROUTE: "Show Route",
        SESSION_CONTROLS: "Controls",
        START_TRACKING: "Start Tracking",
        STOP_TRACKING: "Stop Tracking",
        CENTER_BUS: "Center Bus",
        HIDE_ROUTE: "Hide Route",
        RESET: "Reset Map",
        LIVE_STATUS: "Live Status",
        BUS_ID: "Bus ID",
        STATUS: "Status",
        ETA: "ETA",
        DISTANCE: "Distance Left",
        SPEED: "Speed",
        MINS: "mins",
        KM: "km",
        KMH: "km/h",
        ARRIVED: "Arrived",
        STOPPED: "Stopped",
        CENTERED: "Centered on bus",
        HIDDEN: "Route hidden",
        RESET_MSG: "The map has been reset",
        BUS_NOT_TRACKING: "Bus is not currently tracking",
        ROUTE_NOT_SELECTED: "Please select a route first",
        ROUTE_NOT_SELECTED_FULL: "Please select a destination village first",
        ROUTE_SHOW_PROMPT: "Please select both starting and destination locations.",
        ROUTE_SHOW_SUCCESS_FINAL: "[FROM] నుండి [TO] కు మార్గం కనిపించబడింది.",
        ROUTE_SHOW_UNSELECTED_FINAL: "దయచేసి ప్రారంభ స్థలం మరియు గమ్యస్థానాన్ని ఎంచుకోండి.",
        BUS_LOC_SUCCESS: "Showing the current live location of the bus.",
        BUS_LOC_FAIL: "Bus location is currently unavailable. please try again later."
    },
    TE: {
        APP_TITLE: "ట్రాక్ఐటి",
        FROM_LABEL: "బయలుదేరు గ్రామం",
        TO_LABEL: "చేరుకొను గ్రామం",
        SHOW_ROUTE: "మార్గం చూపండి",
        SESSION_CONTROLS: "నియంత్రణలు",
        START_TRACKING: "ట్రాకింగ్ మొదలైంది",
        STOP_TRACKING: "ట్రాకింగ్ ఆపబడింది",
        CENTER_BUS: "బస్ చూపిస్తుంది",
        HIDE_ROUTE: "మార్గం దాచండి",
        RESET: "మళ్ళీ మొదటి నుండి",
        LIVE_STATUS: "లైవ్ వివరాలు",
        BUS_ID: "బస్సు నంబర్",
        STATUS: "స్థితి",
        ETA: "చేరు సమయం",
        DISTANCE: "మిగిలిన దూరం",
        SPEED: "వేగం",
        MINS: "నిమిషాలు",
        KM: "కి.మీ",
        KMH: "కి.మీ/గం",
        ARRIVED: "గమ్యం చేరుకుంది",
        STOPPED: "ఆగింది",
        CENTERED: "బస్ కనిపించబడింది",
        HIDDEN: "మార్గం దాచబడింది",
        RESET_MSG: "మ్యాప్ రీసెట్ చేయబడింది",
        ROUTE_SHOW_SUCCESS_FINAL: "[FROM] నుండి [TO] కు మార్గం కనిపించబడింది.",
        ROUTE_SHOW_UNSELECTED_FINAL: "దయచేసి ప్రారంభ స్థలం మరియు గమ్యస్థానాన్ని ఎంచుకోండి.",
        BUS_LOC_SUCCESS: "బస్ కనిపించబడింది.",
        BUS_LOC_FAIL: "బస్ స్థానం అందుబాటులో లేదు. దయచేసి తరువాత ప్రయత్నించండి."
    }
};

window.speakTelugu = function(text) {
    const msg = new SpeechSynthesisUtterance(text);
    msg.lang = "te-IN";
    msg.rate = 0.9;
    
    // Fallback assignment to ensure it speaks naturally
    if (window.voice && window.voice.getVoiceForLanguage) {
        const selectedVoice = window.voice.getVoiceForLanguage("te-IN");
        if (selectedVoice) msg.voice = selectedVoice;
    }

    speechSynthesis.cancel();
    speechSynthesis.speak(msg);
};

class VoiceAssistant {
    constructor() {
        this.synth = window.speechSynthesis;
        const savedLang = localStorage.getItem('trackit_lang');
        this.currentLang = savedLang ? savedLang : 'EN';

        this.voices = [];
        this.loadVoices();
        if (this.synth && this.synth.onvoiceschanged !== undefined) {
            this.synth.onvoiceschanged = () => this.loadVoices();
        }
    }

    loadVoices() {
        if (!this.synth) return;
        this.voices = this.synth.getVoices();
    }

    getVoiceForLanguage(langCode) {
        if (!this.voices || this.voices.length === 0) {
            this.loadVoices();
        }
        if (!this.voices || this.voices.length === 0) return null;

        let searchLang = langCode.toLowerCase();
        let voice = this.voices.find(v => v.lang.toLowerCase() === searchLang || v.lang.toLowerCase() === searchLang.replace('-', '_'));

        if (!voice && searchLang.startsWith('te')) {
            voice = this.voices.find(v => v.lang.toLowerCase().includes('te'));
            if (!voice) {
                voice = this.voices.find(v => v.name.toLowerCase().includes('telugu'));
            }
            if (!voice) {
                // Fallback to best available Indian voice
                voice = this.voices.find(v => v.lang.toLowerCase().includes('hi-in')) ||
                    this.voices.find(v => v.lang.toLowerCase().includes('en-in')) ||
                    this.voices.find(v => v.name.toLowerCase().includes('india'));
            }
            if (!voice) {
                voice = this.voices[0]; // absolute fallback
            }
        }
        if (!voice && searchLang.startsWith('en')) {
            voice = this.voices.find(v => v.lang.toLowerCase().includes('en-in')) ||
                this.voices.find(v => v.lang.toLowerCase().includes('en-gb')) ||
                this.voices.find(v => v.lang.toLowerCase().includes('en-us')) ||
                this.voices.find(v => v.lang.toLowerCase().includes('en'));
        }
        return voice || this.voices[0];
    }

    setLanguage(lang) {
        this.currentLang = lang;
        localStorage.setItem('trackit_lang', lang);
    }

    speak(key) {
        if (!this.synth) return;
        this.synth.cancel();

        setTimeout(() => {
            const text = Dictionary[this.currentLang][key] || key;
            const utterance = new SpeechSynthesisUtterance(text);

            const langCode = this.currentLang === 'TE' ? 'te-IN' : 'en-IN';

            const selectedVoice = this.getVoiceForLanguage(langCode);
            if (selectedVoice) {
                utterance.voice = selectedVoice;
            }
            utterance.lang = langCode;

            // Slower rate for rural accessibility clarity
            utterance.rate = 0.85;
            utterance.pitch = 1.0;
            utterance.volume = 1.0; // Loud enough

            this.synth.speak(utterance);
        }, 50);
    }

    _safeSpeak(utterance) {
        if (!this.synth) return;
        
        // Prevent Chrome bug where cancel() on idle breaks the queue
        if (this.synth.speaking || this.synth.pending) {
            this.synth.cancel();
        }
        
        // Un-stick the synthesis engine
        if (typeof this.synth.resume === 'function') {
            this.synth.resume();
        }

        setTimeout(() => {
            this.synth.speak(utterance);
        }, 100);
    }

    speakDirectText(text) {
        if (!this.synth) return;
        
        const langCode = this.currentLang === 'TE' ? 'te-IN' : 'en-IN';
        const utterance = new SpeechSynthesisUtterance(text);
        
        const selectedVoice = this.getVoiceForLanguage(langCode);
        if (selectedVoice) {
            utterance.voice = selectedVoice;
        }
        utterance.lang = langCode;
        utterance.rate = 0.9;
        utterance.volume = 1.0;
        
        this._safeSpeak(utterance);
    }

    triggerTeluguVoice() {
        window.speakTelugu("తెలుగు భాషకు మార్చబడింది.");
    }

    triggerEnglishVoice() {
        if (!this.synth) return;
        
        const msg = new SpeechSynthesisUtterance("English language selected");
        msg.lang = "en-IN";
        msg.rate = 0.9;
        msg.pitch = 1.0;
        
        const selectedVoice = this.getVoiceForLanguage("en-IN");
        if (selectedVoice) {
            msg.voice = selectedVoice;
        }

        this._safeSpeak(msg);
    }
}

class VoiceRecognition {
    constructor(onCommand) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            console.error("Speech Recognition not supported.");
            return;
        }
        this.recognition = new SpeechRecognition();
        this.recognition.continuous = false; // PUSH-TO-TALK STRICT
        this.recognition.interimResults = false;
        this.onCommand = onCommand;
        this.silenceTimeout = null;

        this.recognition.onresult = (event) => {
            if (this.silenceTimeout) clearTimeout(this.silenceTimeout);
            
            const last = event.results.length - 1;
            const transcript = event.results[last][0].transcript;
            
            if (window.app && window.app.commandHandler) {
                const intent = window.app.commandHandler.detectIntent(transcript, window.voice.currentLang);
                if (intent.command && this.onCommand) {
                    this.onCommand(intent.command, transcript, intent.payload);
                }
            } else {
                this.parseCommand(transcript.toLowerCase());
            }
            this.stop(); // auto stop after one command
        };

        this.recognition.onerror = (event) => {
            if (event.error !== 'no-speech') {
                console.error("Speech recognition error", event.error);
            }
            this.stop();
        };

        this.recognition.onend = () => {
             if (this.silenceTimeout) clearTimeout(this.silenceTimeout);
             if (window.app && window.app.micBtn) {
                 window.app.micBtn.classList.remove('listening');
             }
        };
    }

    start(lang) {
        if (!this.recognition) return;
        this.recognition.lang = lang === 'TE' ? 'te-IN' : 'en-IN';
        try {
            this.recognition.start();
            // Auto stop after 4000ms if no speech
            if (this.silenceTimeout) clearTimeout(this.silenceTimeout);
            this.silenceTimeout = setTimeout(() => {
                this.stop();
            }, 4000);
        } catch (e) {
            console.error(e);
        }
    }

    stop() {
        if (!this.recognition) return;
        if (this.silenceTimeout) clearTimeout(this.silenceTimeout);
        try {
            this.recognition.stop();
            if (window.app && window.app.micBtn) {
                window.app.micBtn.classList.remove('listening');
            }
        } catch (e) { }
    }

    parseCommand(transcript) {
        let command = null;
        let trans = transcript.trim();

        if (trans.includes("start tracking") || trans.includes("praram") || trans.includes("ప్రారంభించండి") || trans.includes("start")) {
            command = "START_TRACKING";
        } else if (trans.includes("stop tracking") || trans.includes("aapandi") || trans.includes("ఆపండి") || trans.includes("stop")) {
            command = "STOP_TRACKING";
        } else if (trans.includes("bus ekkada") || trans.includes("where is") || trans.includes("బస్ ఎక్కడ") || trans.includes("ekkada")) {
            command = "BUS_LOCATION";
        } else if (trans.includes("eta") || trans.includes("time") || trans.includes("ఎంత సమయం")) {
            command = "ETA";
        } else if (trans.includes("nundi") || trans.includes("నుండి") || trans.includes("to") || trans.includes("varaku") || trans.includes("వరకు")) {
            command = "ROUTE";
        }

        if (command && this.onCommand) {
            this.onCommand(command, transcript, null);
        }
    }
}

window.voice = new VoiceAssistant();
window.VoiceRecognition = VoiceRecognition;
