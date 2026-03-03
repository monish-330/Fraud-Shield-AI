import { Language } from './i18n';

export interface AnalysisResult {
  riskScore: number;
  riskLevel: 'Low' | 'Medium' | 'High';
  reasons: string[];
  detectedCategories: string[];
  languageUsed: string;
}

const KEYWORDS = {
  en: {
    urgency: ['urgent', 'immediately', 'now', 'action required', 'expiring', 'final notice', 'blocked', 'suspended'],
    financial: ['bank', 'account', 'upi', 'kyc', 'card', 'transaction', 'verify', 'winner', 'loan', 'credit', 'payment'],
    emotional: ['congratulations', 'won', 'lucky', 'dear customer', 'unusual activity', 'gift'],
    suspiciousLink: ['http:', 'bit.ly', 't.co', 'tinyurl', '.xyz', '.site', '.click', 'update-now', 'verify-account']
  },
  ta: {
    urgency: ['விரைவாக', 'உடனடியாக', 'இப்போதே', 'முக்கியம்', 'காலாவதி', 'தடை', 'நிறுத்தப்பட்டது'],
    financial: ['வங்கி', 'கணக்கு', 'பணம்', 'வெற்றி', 'கடன்', 'பரிவர்த்தனை', 'சரிபார்க்கவும்', 'வாடிக்கையாளர்'],
    emotional: ['வாழ்த்துக்கள்', 'வென்றீர்கள்', 'அதிர்ஷ்டம்', 'அன்புள்ள', 'பரிசு'],
    suspiciousLink: ['http:', 'bit.ly', 't.co', 'tinyurl', '.xyz', '.site', '.click']
  },
  hi: {
    urgency: ['तुरंत', 'जल्दी', 'अभी', 'अत्यावश्यक', 'अंतिम सूचना', 'बंद', 'निलंबित'],
    financial: ['बैंक', 'खाता', 'पैसा', 'जीत', 'ऋण', 'लेन-देन', 'सत्यापित', 'ग्राहक', 'लोन'],
    emotional: ['बधाई', 'जीता', 'भाग्यशाली', 'प्रिय', 'उपहार'],
    suspiciousLink: ['http:', 'bit.ly', 't.co', 'tinyurl', '.xyz', '.site', '.click']
  }
};

export function detectLanguage(text: string): Language {
  const tamilRegex = /[\u0B80-\u0BFF]/;
  const hindiRegex = /[\u0900-\u097F]/;

  if (tamilRegex.test(text)) return 'ta';
  if (hindiRegex.test(text)) return 'hi';
  return 'en';
}

export function analyzeMessage(message: string, langMode: 'auto' | Language): AnalysisResult {
  const cleanMessage = message.trim().toLowerCase();
  const lang = langMode === 'auto' ? detectLanguage(message) : langMode;
  
  let score = 0;
  const reasons: string[] = [];
  const detectedCategories: string[] = [];

  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const hasUrl = urlRegex.test(cleanMessage);

  // 1. Urgency Check
  const urgencyWords = KEYWORDS[lang].urgency;
  if (urgencyWords.some(word => cleanMessage.includes(word))) {
    score += 25;
    detectedCategories.push('Urgency');
    reasons.push(lang === 'en' ? 'Uses urgent or threatening language.' : lang === 'ta' ? 'அவசர அல்லது மிரட்டும் மொழியைப் பயன்படுத்துகிறது.' : 'अत्यावश्यक या डराने वाली भाषा का उपयोग करता है।');
  }

  // 2. Financial Check
  const financialWords = KEYWORDS[lang].financial;
  if (financialWords.some(word => cleanMessage.includes(word))) {
    score += 30;
    detectedCategories.push('Financial');
    reasons.push(lang === 'en' ? 'Mentions banking or financial sensitive terms.' : lang === 'ta' ? 'வங்கி அல்லது நிதி தொடர்பான விதிமுறைகளைக் குறிப்பிடுகிறது.' : 'बैंकिंग या वित्तीय संवेदनशील शब्दों का उल्लेख है।');
  }

  // 3. Emotional Check
  const emotionalWords = KEYWORDS[lang].emotional;
  if (emotionalWords.some(word => cleanMessage.includes(word))) {
    score += 15;
    detectedCategories.push('Emotional');
    reasons.push(lang === 'en' ? 'Attempts emotional manipulation or false excitement.' : lang === 'ta' ? 'உணர்ச்சி ரீதியான கையாளுதல் அல்லது தவறான உற்சாகத்தை முயற்சிக்கிறது.' : 'भावनात्मक हेरफेर या गलत उत्साह का प्रयास करता है।');
  }

  // 4. Link Check
  const linkPatterns = KEYWORDS[lang].suspiciousLink;
  if (hasUrl) {
    score += 15; // Base link score
    if (linkPatterns.some(pattern => cleanMessage.includes(pattern))) {
      score += 15;
      detectedCategories.push('Suspicious Link');
      reasons.push(lang === 'en' ? 'Contains suspicious or shortened URLs.' : lang === 'ta' ? 'சந்தேகத்திற்கிடமான அல்லது சுருக்கப்பட்ட இணைப்புகளைக் கொண்டுள்ளது.' : 'इसमें संदिग्ध या संक्षिप्त URL हैं।');
    }
  }

  // Multi-category bonus
  if (detectedCategories.length > 1) {
    score += 10;
  }

  score = Math.min(score, 100);

  const riskLevel = score >= 70 ? 'High' : score >= 40 ? 'Medium' : 'Low';

  return {
    riskScore: score,
    riskLevel,
    reasons,
    detectedCategories,
    languageUsed: lang === 'en' ? 'English' : lang === 'ta' ? 'Tamil' : 'Hindi'
  };
}
