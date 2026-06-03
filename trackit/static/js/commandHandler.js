class CommandHandler {
    constructor(villagesList) {
        this.villagesList = villagesList || [];
    }

    setVillagesList(villagesList) {
        this.villagesList = villagesList;
    }

    normalizeText(text) {
        // Lowercase and remove punctuation
        return text.toLowerCase().replace(/[.,!?]/g, '').trim();
    }

    detectIntent(transcript, currentLang) {
        const text = this.normalizeText(transcript);

        let intent = {
            command: null,
            payload: null
        };

        // 1. Dynamic Route Detection: "From Adilabad to Bhadradri" or just names mixed in
        // We look for village names in the text
        const foundVillages = [];
        for (let v of this.villagesList) {
            const nameEn = v.name_en.toLowerCase();
            const nameTe = v.name_te ? v.name_te.toLowerCase() : '';

            if (text.includes(nameEn) || (nameTe && text.includes(nameTe))) {
                foundVillages.push({
                    id: v.id,
                    en: nameEn,
                    te: nameTe,
                    orig: v
                });
            }
        }

        // 2. Exact match route commands
        if (foundVillages.length >= 2) {
            // Sort by order of appearance in text
            foundVillages.sort((a, b) => {
                const idxA = Math.max(text.indexOf(a.en), text.indexOf(a.te));
                const idxB = Math.max(text.indexOf(b.en), text.indexOf(b.te));
                return idxA - idxB;
            });

            // Ensure they are distinct
            if (foundVillages[0].id !== foundVillages[1].id) {
                intent.command = "ROUTE";
                intent.payload = {
                    from: foundVillages[0].orig,
                    to: foundVillages[1].orig
                };
                return intent; // prioritize explicit route match
            }
        }

        // 3. Keyword/Intent Matching
        // English
        if (text.includes("start tracking")) intent.command = "START_TRACKING";
        else if (text.includes("stop tracking")) intent.command = "STOP_TRACKING";
        else if (text.includes("center on bus") || text.includes("center bus") || text.includes("where is bus") || text.includes("bus location") || text.includes("track bus") || text.includes("follow bus") || text.includes("locate bus") || text.includes("bus chekkada")) intent.command = "CENTER_BUS";
        else if (text.includes("unhide route") || text.includes("make route visible") || text.includes("see route")) intent.command = "UNHIDE_ROUTE";
        else if (text.includes("show route") || text.includes("display route") || text.includes("reveal route") || text.includes("route show")) intent.command = "SHOW_ROUTE";
        else if (text.includes("hide route") || text.includes("invisible route") || text.includes("remove route from map") || text.includes("clear route")) intent.command = "HIDE_ROUTE";
        else if (text.includes("reset map") || text.includes("reset") || text.includes("clear map") || text.includes("start over") || text.includes("restart map") || text.includes("new search") || text.includes("go back")) intent.command = "RESET_MAP";

        // Telugu
        else if (text.includes("మార్గం చూపించు") || text.includes("మార్గం చూపించండి") || text.includes("maargam chupinchu") || text.includes("maargam chupinchandi")) {
            intent.command = "SHOW_ROUTE";
        }
        else if (text.includes("మార్గం దాచు") || text.includes("maargam dachu")) intent.command = "HIDE_ROUTE";
        else if (text.includes("మళ్ళీ మొదటికి") || text.includes("మళ్ళి మొదటికి") || text.includes("మొదటికి") || text.includes("ప్రారంభించు") ||
            text.includes("mallii modatiki") || text.includes("malli modhatiki") || text.includes("malli modatiki") || text.includes("modhatiki") || text.includes("modatiki")) {
            intent.command = "RESET_MAP";
        }
        else if (text.includes("బస్ చూపించు") || text.includes("ఎక్కడ ఉంది") || text.includes("bus chupinchu") || text.includes("బస్ ఎక్కడ ఉంది") || text.includes("bus ఎక్కడ ఉంది") || text.includes("bus chekkada")) intent.command = "CENTER_BUS";
        else if (text.includes("ట్రాకింగ్ ప్రారంభించు") || text.includes("tracking prarambhinchu") || text.includes("praram") || text.includes("ప్రారంభించండి")) intent.command = "START_TRACKING";
        else if (text.includes("ట్రాకింగ్ ఆపు") || text.includes("tracking aapu") || text.includes("aapandi") || text.includes("ఆపండి")) intent.command = "STOP_TRACKING";
        else if (text.includes("ఎక్కడ") || text.includes("ekkada")) intent.command = "CENTER_BUS";
        else if (text.includes("eta") || text.includes("time") || text.includes("ఎంత సమయం")) intent.command = "ETA";

        return intent;
    }
}

window.CommandHandler = CommandHandler;
