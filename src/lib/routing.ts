import type { RoutingRule, UrgencyLevel } from '../types/civic.js';
import { getCategoryBySlug } from './categories.js';
import { DEFAULT_ROUTING_RULES, JABALPUR_LOCALITIES, getDepartmentById } from './jabalpur.js';

export interface RoutingDecision {
  suggestedDepartmentId: string;
  departmentNameEn: string;
  departmentNameHi: string;
  uncertainJurisdiction: boolean;
  explanationEn: string;
  explanationHi: string;
  disclaimerEn: string;
  disclaimerHi: string;
}

export function suggestDepartmentRouting(
  params: {
    categorySlug: string;
    locality?: string;
    ward?: string;
    road?: string;
    urgency?: UrgencyLevel;
  },
  customRules: RoutingRule[] = DEFAULT_ROUTING_RULES
): RoutingDecision {
  const category = getCategoryBySlug(params.categorySlug);
  const localityText = `${params.locality ?? ''} ${params.ward ?? ''} ${params.road ?? ''}`.toLowerCase();

  // Check if location sits inside Cantonment Board or Highway corridor where ownership differs from JMC
  const matchedLocality = JABALPUR_LOCALITIES.find(
    (loc) =>
      localityText.includes(loc.name.toLowerCase()) ||
      (params.ward && loc.ward.toLowerCase() === params.ward.toLowerCase())
  );

  const isCantonment =
    matchedLocality?.jurisdictionType === 'cantonment' ||
    localityText.includes('cantt') ||
    localityText.includes('cantonment') ||
    localityText.includes('sadar') ||
    localityText.includes('khamaria');

  const isHighwayOrBridge =
    matchedLocality?.jurisdictionType === 'pwd_highway' ||
    localityText.includes('highway') ||
    localityText.includes('nh-') ||
    localityText.includes('nh ') ||
    localityText.includes('bridge') ||
    localityText.includes('flyover');

  // If Cantonment road/sanitation/streetlight ownership is uncertain vs JMC, route to verification queue
  if (
    isCantonment &&
    ['roads-and-potholes', 'garbage-and-solid-waste', 'streetlights', 'drainage-and-sewage', 'parks-and-public-spaces'].includes(
      params.categorySlug
    )
  ) {
    const verifDept = getDepartmentById('district-verification');
    return {
      suggestedDepartmentId: verifDept.id,
      departmentNameEn: verifDept.nameEn,
      departmentNameHi: verifDept.nameHi,
      uncertainJurisdiction: true,
      explanationEn:
        'This locality overlaps Cantonment / defence-estate boundaries where municipal vs Cantonment Board responsibility must be verified before assignment.',
      explanationHi:
        'यह क्षेत्र छावनी (कैंट) सीमा से जुड़ा है, इसलिए नगर निगम या कैंट बोर्ड के क्षेत्राधिकार की पुष्टि के लिए इसे सत्यापन कतार में रखा गया है।',
      disclaimerEn:
        'Platform suggestion only — NagarFix does not issue official government assignments without authorized integration.',
      disclaimerHi:
        'यह केवल प्लेटफ़ॉर्म सुझाव है — अधिकृत एकीकरण के बिना नगरफिक्स सरकारी आदेश जारी नहीं करता।',
    };
  }

  // Highway or major bridge road issues suggest MP PWD instead of JMC ward roads
  if (
    isHighwayOrBridge &&
    ['roads-and-potholes', 'infrastructure-degradation'].includes(params.categorySlug)
  ) {
    const pwdDept = getDepartmentById('mp-pwd');
    return {
      suggestedDepartmentId: pwdDept.id,
      departmentNameEn: pwdDept.nameEn,
      departmentNameHi: pwdDept.nameHi,
      uncertainJurisdiction: false,
      explanationEn:
        'Major highway or bridge corridors in Jabalpur commonly fall under Public Works / highway division review rather than residential ward roads.',
      explanationHi:
        'जबलपुर के मुख्य राजमार्ग और पुल सामान्यतः लोक निर्माण विभाग / राजमार्ग संभाग के अंतर्गत आते हैं।',
      disclaimerEn:
        'Platform routing recommendation subject to verification; external government dispatch remains disabled unless authorized.',
      disclaimerHi:
        'यह सत्यापन के अधीन सुझाव है; अधिकृत अनुमति के बिना स्वचालित सरकारी प्रेषण बंद है।',
    };
  }

  // Match active custom/default routing rules ordered by priority
  const matchingRules = customRules
    .filter((r) => r.active && r.categorySlug === params.categorySlug)
    .filter((r) => {
      if (!r.wardPattern) return true;
      return localityText.includes(r.wardPattern.toLowerCase());
    })
    .sort((a, b) => b.priority - a.priority);

  const deptId = matchingRules[0]?.departmentId ?? category?.defaultDepartmentId ?? 'district-verification';
  const dept = getDepartmentById(deptId);
  const uncertain = dept.id === 'district-verification';

  return {
    suggestedDepartmentId: dept.id,
    departmentNameEn: dept.nameEn,
    departmentNameHi: dept.nameHi,
    uncertainJurisdiction: uncertain,
    explanationEn: uncertain
      ? 'Jurisdiction or category requires human review at the verification desk before departmental routing.'
      : `Suggested based on category "${category?.nameEn ?? params.categorySlug}" and ${matchedLocality ? `${matchedLocality.name} (${matchedLocality.ward})` : 'Jabalpur ward context'}.`,
    explanationHi: uncertain
      ? 'विभागीय प्रेषण से पहले इस शिकायत के क्षेत्राधिकार की मानव समीक्षा आवश्यक है।'
      : `श्रेणी "${category?.nameHi ?? params.categorySlug}" और ${matchedLocality ? `${matchedLocality.name} (${matchedLocality.ward})` : 'जबलपुर क्षेत्र'} के आधार पर सुझाया गया।`,
    disclaimerEn:
      'Platform recommendation only. Not an official municipal allotment unless handled through an authorized channel.',
    disclaimerHi:
      'केवल प्लेटफ़ॉर्म अनुशंसा। अधिकृत चैनल के बिना यह आधिकारिक सरकारी आवंटन नहीं है।',
  };
}

export function assessUrgencySuggestion(params: {
  categorySlug: string;
  immediateHazard: boolean;
  description: string;
}): { suggestedUrgency: UrgencyLevel; rationaleEn: string; rationaleHi: string } {
  const text = params.description.toLowerCase();
  const hazardKeywords = ['spark', 'live wire', 'collapse', 'open manhole', 'flood', 'accident', 'fire', 'sewage inside'];
  const highKeywords = ['no water', 'main pipe', 'dark', 'blocked', 'hospital', 'school', 'overflow'];

  if (params.immediateHazard || hazardKeywords.some((k) => text.includes(k))) {
    return {
      suggestedUrgency: 'critical',
      rationaleEn: 'Immediate public safety risk indicated. If there is danger to life, contact 112 / 1912 immediately.',
      rationaleHi: 'तात्कालिक जन-सुरक्षा जोखिम चिह्नित। जीवन संकट होने पर तुरंत 112 / 1912 पर संपर्क करें।',
    };
  }

  if (highKeywords.some((k) => text.includes(k))) {
    return {
      suggestedUrgency: 'high',
      rationaleEn: 'Essential civic service disruption or sensitive zone impact detected.',
      rationaleHi: 'आवश्यक नागरिक सेवा बाधा या संवेदनशील क्षेत्र प्रभाव चिह्नित।',
    };
  }

  return {
    suggestedUrgency: 'medium',
    rationaleEn: 'Standard priority; officers may adjust urgency after field verification.',
    rationaleHi: 'सामान्य प्राथमिकता; क्षेत्रीय सत्यापन के बाद अधिकारी प्राथमिकता अद्यतन कर सकते हैं।',
  };
}
