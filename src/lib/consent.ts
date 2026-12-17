import type {
  ConsentLanguage,
  ConsentPurpose,
  ConsentRecord,
} from "@/lib/lead-types"

/**
 * Draft notice text. Compliance must approve every language before launch.
 * Bump the version whenever the wording changes, so each record shows what was agreed to.
 */
export const CONSENT_NOTICE_VERSION = "2026-12-draft-1"

export const CONSENT_LANGUAGES: ReadonlyArray<{
  value: ConsentLanguage
  label: string
}> = [
  { value: "en", label: "English" },
  { value: "hi", label: "हिन्दी" },
  { value: "mr", label: "मराठी" },
]

export const CONSENT_TEXT: Record<
  ConsentLanguage,
  Record<ConsentPurpose, string> & { optional: string; rights: string }
> = {
  en: {
    enquiry:
      "Use my name, mobile number, date of birth, address and loan needs to process this loan enquiry and contact me about it.",
    credit_report:
      "Check my credit report with credit bureaus to see which loan I may get.",
    kyc: "Use my ID, PAN and permanent address to verify who I am, as required by law. Sharing Aadhaar is my choice. I can use another ID.",
    photo_location:
      "Take my photo once and save the time and location with it, to verify who I am.",
    optional: "Optional",
    rights:
      "You can withdraw consent or raise a complaint at your MGHF branch. You can also complain to the Data Protection Board of India.",
  },
  hi: {
    enquiry:
      "इस लोन पूछताछ को आगे बढ़ाने और मुझसे संपर्क करने के लिए मेरे नाम, मोबाइल नंबर, जन्मतिथि, पते और लोन की ज़रूरत की जानकारी का उपयोग करें।",
    credit_report:
      "मुझे कौन सा लोन मिल सकता है, यह जानने के लिए क्रेडिट ब्यूरो से मेरी क्रेडिट रिपोर्ट देखें।",
    kyc: "कानून के अनुसार मेरी पहचान जाँचने के लिए मेरे पहचान पत्र, पैन और स्थायी पते का उपयोग करें। आधार देना मेरी इच्छा पर है। मैं दूसरा पहचान पत्र दे सकता/सकती हूँ।",
    photo_location:
      "मेरी पहचान जाँचने के लिए एक बार मेरी फ़ोटो लें और उसके साथ समय और स्थान सेव करें।",
    optional: "वैकल्पिक",
    rights:
      "आप अपनी MGHF शाखा में सहमति वापस ले सकते हैं या शिकायत कर सकते हैं। आप भारतीय डेटा संरक्षण बोर्ड में भी शिकायत कर सकते हैं।",
  },
  mr: {
    enquiry:
      "या कर्ज चौकशीवर प्रक्रिया करण्यासाठी आणि माझ्याशी संपर्क साधण्यासाठी माझे नाव, मोबाइल नंबर, जन्मतारीख, पत्ता आणि कर्जाची गरज ही माहिती वापरा.",
    credit_report:
      "मला कोणते कर्ज मिळू शकते हे पाहण्यासाठी क्रेडिट ब्युरोकडून माझा क्रेडिट रिपोर्ट तपासा.",
    kyc: "कायद्यानुसार माझी ओळख पडताळण्यासाठी माझे ओळखपत्र, पॅन आणि कायमचा पत्ता वापरा. आधार देणे ऐच्छिक आहे. मी दुसरे ओळखपत्र देऊ शकतो/शकते.",
    photo_location:
      "माझी ओळख पडताळण्यासाठी एकदा माझा फोटो घ्या आणि त्यासोबत वेळ व ठिकाण सेव्ह करा.",
    optional: "ऐच्छिक",
    rights:
      "तुम्ही तुमच्या MGHF शाखेत संमती मागे घेऊ शकता किंवा तक्रार करू शकता. तुम्ही भारतीय डेटा संरक्षण मंडळाकडेही तक्रार करू शकता.",
  },
}

/** Short names for the review screen. */
export const CONSENT_LABELS: Record<ConsentPurpose, string> = {
  enquiry: "Loan enquiry",
  credit_report: "Credit report",
  kyc: "Identity check",
  photo_location: "Photo and location",
}

export function createConsentRecord(language: ConsentLanguage): ConsentRecord {
  return {
    acceptedAt: new Date().toISOString(),
    language,
    noticeVersion: CONSENT_NOTICE_VERSION,
  }
}

const ACKNOWLEDGEMENT: Record<
  ConsentLanguage,
  { received: string; reference: string; loan: string; call: string }
> = {
  en: {
    received: "MGHF has received your loan enquiry.",
    reference: "Reference",
    loan: "Loan",
    call: "Questions? Call",
  },
  hi: {
    received: "MGHF को आपकी लोन पूछताछ मिल गई है।",
    reference: "संदर्भ संख्या",
    loan: "लोन",
    call: "सवाल हैं? कॉल करें",
  },
  mr: {
    received: "MGHF ला तुमची कर्ज चौकशी मिळाली आहे.",
    reference: "संदर्भ क्रमांक",
    loan: "कर्ज",
    call: "प्रश्न आहेत? कॉल करा",
  },
}

/** Customer-facing receipt. Holds no identity numbers, since it leaves the app. */
export function buildAcknowledgement(
  language: ConsentLanguage,
  details: { leadId: string; date: string; loan: string; phone: string }
): string {
  const t = ACKNOWLEDGEMENT[language]
  return [
    t.received,
    `${t.reference}: ${details.leadId} (${details.date})`,
    `${t.loan}: ${details.loan}`,
    details.phone && `${t.call} ${details.phone}`,
  ]
    .filter(Boolean)
    .join("\n")
}
