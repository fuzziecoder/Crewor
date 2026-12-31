export type Locale = "en" | "ta" | "hi";

export const LOCALE_LABELS: Record<Locale, string> = {
  en: "English",
  ta: "தமிழ் (Tamil)",
  hi: "हिन्दी (Hindi)",
};

export const TRANSLATIONS: Record<
  Locale,
  {
    nav_home: string;
    nav_map: string;
    nav_chat: string;
    nav_saved: string;
    nav_profile: string;
    my_shifts: string;
    apply_free: string;
    zero_fee_banner: string;
    no_aadhaar: string;
    safety_mode: string;
    work_passport: string;
    squads: string;
    language: string;
  }
> = {
  en: {
    nav_home: "Home",
    nav_map: "Map",
    nav_chat: "Chat",
    nav_saved: "Saved",
    nav_profile: "Profile",
    my_shifts: "My Shifts",
    apply_free: "Apply · ₹0 fee",
    zero_fee_banner: "Zero fee to apply. Always.",
    no_aadhaar: "18+ only · No Aadhaar or PAN stored",
    safety_mode: "Safety Mode",
    work_passport: "Work Passport",
    squads: "Squads",
    language: "Language",
  },
  ta: {
    nav_home: "முகப்பு",
    nav_map: "வரைபடம்",
    nav_chat: "உரையாடல்",
    nav_saved: "சேமித்தவை",
    nav_profile: "சுயவிவரம்",
    my_shifts: "என் பணிநேரங்கள்",
    apply_free: "விண்ணப்பிக்கவும் · ₹0 கட்டணம்",
    zero_fee_banner: "விண்ணப்பிக்க கட்டணம் இல்லை. எப்போதும்.",
    no_aadhaar: "18+ மட்டும் · ஆதார்/PAN சேமிக்கப்படாது",
    safety_mode: "பாதுகாப்பு முறை",
    work_passport: "பணி பாஸ்போர்ட்",
    squads: "குழுக்கள்",
    language: "மொழி",
  },
  hi: {
    nav_home: "होम",
    nav_map: "मैप",
    nav_chat: "चैट",
    nav_saved: "सेव्ड",
    nav_profile: "प्रोफ़ाइल",
    my_shifts: "मेरी शिफ़्ट",
    apply_free: "आवेदन करें · ₹0 शुल्क",
    zero_fee_banner: "आवेदन हमेशा निःशुल्क।",
    no_aadhaar: "केवल 18+ · आधार/PAN कभी नहीं",
    safety_mode: "सुरक्षा मोड",
    work_passport: "वर्क पासपोर्ट",
    squads: "स्क्वाड",
    language: "भाषा",
  },
};
