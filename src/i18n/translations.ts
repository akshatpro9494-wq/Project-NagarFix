import type { LanguageCode } from '../types/civic';

export const TRANSLATIONS = {
  en: {
    brandName: 'NagarFix',
    slogan: 'Your City. Your Voice. Your Future.',
    cityContext: 'Jabalpur, Madhya Pradesh',
    independentNotice:
      'NagarFix is an independent civic technology platform. It is not an official government portal, and automated external government forwarding is disabled unless formally authorized.',
    nav: {
      home: 'Home',
      report: 'Report',
      explore: 'Explore',
      track: 'Track',
      dashboard: 'Dashboard',
      help: 'Help',
      officer: 'Officer',
      admin: 'Admin',
      login: 'Sign in',
      profile: 'Profile',
    },
    cta: {
      reportIssue: 'Report an issue',
      trackComplaint: 'Track a complaint',
      exploreIssues: 'Explore city issues',
      submitReport: 'Submit Complaint',
      saveDraft: 'Save Offline Draft',
      next: 'Continue',
      back: 'Back',
      signInGoogle: 'Continue with Google',
      signOut: 'Sign out',
    },
    home: {
      kicker: 'Jabalpur Civic Infrastructure Desk',
      heroSubtitle:
        'Report potholes, water leaks, dark streetlights, drainage blockages, and public hazards in under a minute—with clear departmental routing suggestions and verifiable before/after evidence.',
      categoriesTitle: '16 Dedicated Civic Categories',
      categoriesSubtitle:
        'Choose an infrastructure issue category to see reporting tips, suggested department routing, and start a guided report.',
      recentTitle: 'Moderated City Activity',
      recentSubtitle:
        'Privacy-safe public summaries from Jabalpur neighborhoods. Citizen personal details and exact house locations are never exposed.',
      howItWorksTitle: 'How NagarFix Accountability Works',
      statsTitle: 'City Accountability Snapshot',
      officialLinksTitle: 'Verified Official Helpline & Emergency Channels',
    },
    mode: {
      demoLabel: 'Simulated Demonstration Sandbox',
      liveLabel: 'Live Firestore Persistence',
      demoBanner:
        'Demonstration Sandbox Active — Sample Jabalpur records and simulated staff views are isolated in your browser and never mixed with live civic data. Do not enter sensitive personal details.',
      liveBanner:
        'Live Persistence Active — Authenticated citizen reports are stored durably in Cloud Firestore. External government forwarding remains disabled unless authorized.',
    },
    report: {
      title: 'Report a Civic Issue',
      steps: ['Category', 'Details', 'Photo', 'Location', 'Review'],
      emergencyWarning:
        'NagarFix is NOT an emergency dispatch service. For live electrical sparks, fires, or immediate danger to life, call 112 or 1912 immediately. Never approach hazardous infrastructure to take photos.',
      duplicateWarning: 'Similar open civic reports were found nearby. Review them before submitting a duplicate.',
      exifNotice:
        'Uploaded photos are compressed in your browser with EXIF location metadata stripped. Please avoid capturing faces or vehicle number plates.',
      optionalPhoto: 'Photograph (Optional)',
      locationModes: {
        manual: 'Manual Entry',
        gps: 'Current GPS',
        map: 'Interactive Map',
      },
    },
    common: {
      loading: 'Loading civic records...',
      empty: 'No records match your current view.',
      searchPlaceholder: 'Search by reference, subject, or locality...',
      allCategories: 'All Categories',
      allStatuses: 'All Statuses',
      privacyNote: 'Privacy Protected · No PII Exposed',
      confirmAffectsMe: 'Confirm this affects my area',
      confirmed: 'Confirmed by you',
      notFoundTitle: 'Page Not Found',
      notFoundBody: 'The civic portal route you requested does not exist or has moved.',
    },
  },
  hi: {
    brandName: 'नगरफिक्स',
    slogan: 'आपका शहर। आपकी आवाज़। आपका भविष्य।',
    cityContext: 'जबलपुर, मध्यप्रदेश',
    independentNotice:
      'नगरफिक्स एक स्वतंत्र नागरिक प्रौद्योगिकी मंच है। यह कोई आधिकारिक सरकारी पोर्टल नहीं है, और औपचारिक अनुमति के बिना स्वचालित सरकारी प्रेषण बंद है।',
    nav: {
      home: 'मुख्य पृष्ठ',
      report: 'रिपोर्ट करें',
      explore: 'समस्याएं देखें',
      track: 'ट्रैक करें',
      dashboard: 'डैशबोर्ड',
      help: 'सहायता',
      officer: 'अधिकारी',
      admin: 'प्रशासन',
      login: 'साइन इन',
      profile: 'प्रोफ़ाइल',
    },
    cta: {
      reportIssue: 'समस्या दर्ज करें',
      trackComplaint: 'शिकायत ट्रैक करें',
      exploreIssues: 'शहर की समस्याएं देखें',
      submitReport: 'शिकायत जमा करें',
      saveDraft: 'ऑफ़लाइन ड्राफ्ट सहेजें',
      next: 'आगे बढ़ें',
      back: 'पीछे',
      signInGoogle: 'Google से साइन इन करें',
      signOut: 'साइन आउट',
    },
    home: {
      kicker: 'जबलपुर नागरिक बुनियादी ढांचा डेस्क',
      heroSubtitle:
        'सड़क के गड्ढे, पानी रिसाव, बंद स्ट्रीट लाइट, जलभराव और सार्वजनिक खतरों की रिपोर्ट एक मिनट से कम समय में करें—स्पष्ट विभागीय सुझाव और पारदर्शी प्रमाण के साथ।',
      categoriesTitle: '16 समर्पित नागरिक श्रेणियां',
      categoriesSubtitle:
        'रिपोर्टिंग सुझाव, संभावित विभाग रूटिंग और त्वरित शिकायत दर्ज करने के लिए किसी श्रेणी को चुनें।',
      recentTitle: 'सत्यापित शहरी गतिविधि',
      recentSubtitle:
        'जबलपुर के मोहल्लों से गोपनीयता-सुरक्षित सारांश। नागरिकों की निजी पहचान या घर का सटीक पता कभी साझा नहीं किया जाता।',
      howItWorksTitle: 'नगरफिक्स जवाबदेही प्रक्रिया',
      statsTitle: 'शहरी जवाबदेही सारांश',
      officialLinksTitle: 'सत्यापित आधिकारिक हेल्पलाइन और आपातकालीन संपर्क',
    },
    mode: {
      demoLabel: 'सिम्युलेटेड डेमो सैंडबॉक्स',
      liveLabel: 'लाइव फ़ायरस्टोर संग्रहण',
      demoBanner:
        'डेमो सैंडबॉक्स सक्रिय है — नमूना जबलपुर रिकॉर्ड आपके ब्राउज़र में अलग रखे गए हैं और लाइव नागरिक डेटा से कभी नहीं मिलते। कृपया निजी जानकारी न भरें।',
      liveBanner:
        'लाइव डेटाबेस सक्रिय — प्रमाणित शिकायतें Cloud Firestore में सुरक्षित रूप से सहेजी जाती हैं। अधिकृत अनुमति के बिना बाहरी सरकारी प्रेषण बंद है।',
    },
    report: {
      title: 'नागरिक समस्या दर्ज करें',
      steps: ['श्रेणी', 'विवरण', 'फ़ोटो', 'स्थान', 'समीक्षा'],
      emergencyWarning:
        'नगरफिक्स आपातकालीन डिस्पैच सेवा नहीं है। बिजली की चिंगारी, आग या जीवन संकट की स्थिति में तुरंत 112 या 1912 पर कॉल करें। फ़ोटो लेने के लिए खतरनाक स्थान के पास न जाएं।',
      duplicateWarning: 'पास के क्षेत्र में मिलती-जुलती खुली शिकायतें मिली हैं। कृपया नई शिकायत से पहले जांच लें।',
      exifNotice:
        'अपलोड की गई फ़ोटो ब्राउज़र में ही संपीड़ित होती है और EXIF लोकेशन मेटाडेटा हटा दिया जाता है। कृपया चेहरों या वाहन नंबर प्लेट से बचें।',
      optionalPhoto: 'फ़ोटो संलग्न करें (वैकल्पिक)',
      locationModes: {
        manual: 'मैनुअल पता',
        gps: 'वर्तमान GPS',
        map: 'इंटरैक्टिव मानचित्र',
      },
    },
    common: {
      loading: 'नागरिक रिकॉर्ड लोड हो रहे हैं...',
      empty: 'वर्तमान फ़िल्टर के लिए कोई रिकॉर्ड नहीं मिला।',
      searchPlaceholder: 'संदर्भ संख्या, विषय या मोहल्ले से खोजें...',
      allCategories: 'सभी श्रेणियां',
      allStatuses: 'सभी स्थितियां',
      privacyNote: 'गोपनीयता सुरक्षित · कोई निजी पहचान सार्वजनिक नहीं',
      confirmAffectsMe: 'पुष्टि करें कि यह मेरे क्षेत्र को प्रभावित करती है',
      confirmed: 'आपने पुष्टि की है',
      notFoundTitle: 'पृष्ठ नहीं मिला',
      notFoundBody: 'आपने जो नागरिक पोर्टल पृष्ठ मांगा है वह उपलब्ध नहीं है।',
    },
  },
} as const;

export function getCopy(lang: LanguageCode) {
  return TRANSLATIONS[lang];
}
