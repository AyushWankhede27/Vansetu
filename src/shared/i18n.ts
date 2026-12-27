import type { LanguageCode } from './types';

export interface Translations {
  demoNotice: string;
  skipToContent: string;
  navSchemes: string;
  navEligibility: string;
  navHowItWorks: string;
  navResources: string;
  navHelp: string;
  navSignIn: string;
  navRegister: string;
  navWorkspace: string;
  heroTitle: string;
  heroSubtitle: string;
  checkEligibility: string;
  exploreSchemes: string;
  tagline: string;
  journeyHeading: string;
  schemesHeading: string;
  announcementsHeading: string;
  faqHeading: string;
  resourcesHeading: string;
  resolveNow: string;
  accessibility: string;
  textSize: string;
  reducedMotion: string;
  darkMode: string;
  lightMode: string;
  lowDataMode: string;
  signOut: string;
}

export const TRANSLATIONS: Record<LanguageCode, Translations> = {
  en: {
    demoNotice:
      'Independent GovTech demonstration with fictional profiles and watermarked sample documents. Not affiliated with any ministry.',
    skipToContent: 'Skip to main content',
    navSchemes: 'Schemes',
    navEligibility: 'Eligibility',
    navHowItWorks: 'How it works',
    navResources: 'Resources',
    navHelp: 'Help',
    navSignIn: 'Sign in',
    navRegister: 'Register',
    navWorkspace: 'Workspace',
    heroTitle: 'Your education. Your opportunity. Your future.',
    heroSubtitle:
      'A calm, transparent workspace helping Scheduled Tribe scholars explore NFST and NOS fellowships, check eligibility with plain explanations, resolve document issues quickly, and track every decision.',
    checkEligibility: 'Check my eligibility',
    exploreSchemes: 'Explore schemes',
    tagline: 'Bridging Aspirations with Opportunities',
    journeyHeading: 'How your scholarship journey works',
    schemesHeading: 'NFST and NOS demo programmes',
    announcementsHeading: 'Announcements and key dates',
    faqHeading: 'Frequently asked questions',
    resourcesHeading: 'Official resources',
    resolveNow: 'Resolve now',
    accessibility: 'Display',
    textSize: 'Text size',
    reducedMotion: 'Reduce motion',
    darkMode: 'Dark theme',
    lightMode: 'Light theme',
    lowDataMode: 'Low-data mode',
    signOut: 'Sign out',
  },
  hi: {
    demoNotice:
      'काल्पनिक प्रोफ़ाइल और वॉटरमार्क किए गए नमूना दस्तावेज़ों के साथ स्वतंत्र GovTech प्रदर्शन। किसी मंत्रालय से संबद्ध नहीं।',
    skipToContent: 'मुख्य सामग्री पर जाएं',
    navSchemes: 'योजनाएं',
    navEligibility: 'पात्रता',
    navHowItWorks: 'प्रक्रिया',
    navResources: 'संसाधन',
    navHelp: 'सहायता',
    navSignIn: 'साइन इन',
    navRegister: 'पंजीकरण',
    navWorkspace: 'कार्यक्षेत्र',
    heroTitle: 'आपकी शिक्षा। आपका अवसर। आपका भविष्य।',
    heroSubtitle:
      'अनुसूचित जनजाति के छात्रों को NFST और NOS छात्रवृत्ति खोजने, स्पष्ट नियमों के साथ पात्रता जांचने, दस्तावेज़ सुधारने और हर निर्णय को ट्रैक करने में मदद करने वाला पारदर्शी मंच।',
    checkEligibility: 'मेरी पात्रता जांचें',
    exploreSchemes: 'योजनाएं देखें',
    tagline: 'आकांक्षाओं को अवसरों से जोड़ना',
    journeyHeading: 'आपकी छात्रवृत्ति यात्रा कैसे काम करती है',
    schemesHeading: 'NFST और NOS डेमो कार्यक्रम',
    announcementsHeading: 'घोषणाएं और महत्वपूर्ण तिथियां',
    faqHeading: 'अक्सर पूछे जाने वाले प्रश्न',
    resourcesHeading: 'आधिकारिक संसाधन',
    resolveNow: 'अभी सुधारें',
    accessibility: 'डिस्प्ले',
    textSize: 'अक्षर आकार',
    reducedMotion: 'कम एनीमेशन',
    darkMode: 'डार्क थीम',
    lightMode: 'लाइट थीम',
    lowDataMode: 'कम डेटा मोड',
    signOut: 'साइन आउट',
  },
  mr: {
    demoNotice:
      'काल्पनिक माहिती आणि वॉटरमार्क केलेल्या नमुना कागदपत्रांसह स्वतंत्र GovTech प्रात्यक्षिक. कोणत्याही मंत्रालयाशी संलग्न नाही.',
    skipToContent: 'मुख्य मजकुराकडे जा',
    navSchemes: 'योजना',
    navEligibility: 'पात्रता',
    navHowItWorks: 'कार्यपद्धती',
    navResources: 'संसाधने',
    navHelp: 'मदत',
    navSignIn: 'साइन इन',
    navRegister: 'नोंदणी',
    navWorkspace: 'कार्यक्षेत्र',
    heroTitle: 'तुमचे शिक्षण. तुमची संधी. तुमचे भविष्य.',
    heroSubtitle:
      'अनुसूचित जमातीच्या विद्यार्थ्यांना NFST आणि NOS शिष्यवृत्ती शोधणे, स्पष्ट नियमांसह पात्रता तपासणे, कागदपत्रांतील त्रुटी दूर करणे आणि प्रत्येक निर्णयाचा मागोवा घेणे सोपे करणारे व्यासपीठ.',
    checkEligibility: 'माझी पात्रता तपासा',
    exploreSchemes: 'योजना पहा',
    tagline: 'आकांक्षांना संधींशी जोडणारा सेतू',
    journeyHeading: 'तुमचा शिष्यवृत्ती प्रवास कसा चालतो',
    schemesHeading: 'NFST आणि NOS डेमो कार्यक्रम',
    announcementsHeading: 'सूचना आणि महत्त्वाच्या तारखा',
    faqHeading: 'वारंवार विचारले जाणारे प्रश्न',
    resourcesHeading: 'अधिकृत संसाधने',
    resolveNow: 'आत्ता सोडवा',
    accessibility: 'डिस्प्ले',
    textSize: 'मजकूर आकार',
    reducedMotion: 'कमी ॲनिमेशन',
    darkMode: 'डार्क थीम',
    lightMode: 'लाइट थीम',
    lowDataMode: 'कमी डेटा मोड',
    signOut: 'साइन आउट',
  },
};

export const LANGUAGE_NAMES: Record<LanguageCode, string> = {
  en: 'English',
  hi: 'हिन्दी',
  mr: 'मराठी',
};
