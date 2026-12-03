import type { Department, RoutingRule } from '../types/civic';

export const JABALPUR_CENTER = {
  lat: 23.1815,
  lng: 79.9864,
};

export interface JabalpurLocality {
  name: string;
  ward: string;
  zone: string;
  lat: number;
  lng: number;
  jurisdictionType: 'jmc' | 'cantonment' | 'pwd_highway';
}

export const JABALPUR_LOCALITIES: JabalpurLocality[] = [
  { name: 'Civil Lines', ward: 'Ward 14', zone: 'Zone 4 (North)', lat: 23.1686, lng: 79.9519, jurisdictionType: 'jmc' },
  { name: 'Napier Town', ward: 'Ward 18', zone: 'Zone 3 (Central)', lat: 23.1628, lng: 79.9397, jurisdictionType: 'jmc' },
  { name: 'Wright Town', ward: 'Ward 21', zone: 'Zone 3 (Central)', lat: 23.1592, lng: 79.9275, jurisdictionType: 'jmc' },
  { name: 'Vijay Nagar', ward: 'Ward 42', zone: 'Zone 6 (West)', lat: 23.1889, lng: 79.9083, jurisdictionType: 'jmc' },
  { name: 'Madan Mahal', ward: 'Ward 24', zone: 'Zone 3 (Central)', lat: 23.1536, lng: 79.9141, jurisdictionType: 'jmc' },
  { name: 'Garha', ward: 'Ward 31', zone: 'Zone 5 (South-West)', lat: 23.1492, lng: 79.8938, jurisdictionType: 'jmc' },
  { name: 'Gorakhpur', ward: 'Ward 28', zone: 'Zone 2 (South)', lat: 23.1455, lng: 79.9296, jurisdictionType: 'jmc' },
  { name: 'Sadar Bazaar', ward: 'Cantt Ward 2', zone: 'Cantonment Board', lat: 23.1565, lng: 79.9578, jurisdictionType: 'cantonment' },
  { name: 'Adhartal', ward: 'Ward 51', zone: 'Zone 7 (North-East)', lat: 23.2102, lng: 79.9498, jurisdictionType: 'jmc' },
  { name: 'Ranjhi', ward: 'Ward 63', zone: 'Zone 8 (East)', lat: 23.1965, lng: 79.9951, jurisdictionType: 'jmc' },
  { name: 'Gwarighat', ward: 'Ward 36', zone: 'Zone 2 (South)', lat: 23.1128, lng: 79.9301, jurisdictionType: 'jmc' },
  { name: 'Khamaria', ward: 'Ward 68', zone: 'Zone 8 (East)', lat: 23.2041, lng: 80.0258, jurisdictionType: 'cantonment' },
  { name: 'Tilwara Ghat', ward: 'Ward 34', zone: 'Zone 5 (South-West)', lat: 23.1121, lng: 79.8744, jurisdictionType: 'pwd_highway' },
  { name: 'Russell Chowk / Shastri Bridge', ward: 'Ward 19', zone: 'Zone 3 (Central)', lat: 23.1645, lng: 79.9362, jurisdictionType: 'pwd_highway' },
];

export const JABALPUR_DEPARTMENTS: Department[] = [
  {
    id: 'jmc-roads',
    nameEn: 'Municipal Roads & Engineering Cell (Suggested)',
    nameHi: 'नगर सड़क एवं अभियांत्रिकी प्रकोष्ठ (सुझावित)',
    shortCode: 'JMC-ROADS',
    jurisdiction: 'Jabalpur Municipal Wards',
    slaVerificationHours: 24,
    slaResolutionHours: 120,
    officialChannelName: 'MP CM Helpline 181 / JMC Citizen Portal',
    officialChannelUrl: 'https://cmhelpline.mp.gov.in/',
    active: true,
  },
  {
    id: 'mp-pwd',
    nameEn: 'Public Works / Arterial Highway Division (Suggested)',
    nameHi: 'लोक निर्माण / मुख्य मार्ग संभाग (सुझावित)',
    shortCode: 'MP-PWD',
    jurisdiction: 'State Highways & Major Bridges in Jabalpur District',
    slaVerificationHours: 24,
    slaResolutionHours: 168,
    officialChannelName: 'MP PWD Grievance / CM Helpline 181',
    officialChannelUrl: 'https://cmhelpline.mp.gov.in/',
    active: true,
  },
  {
    id: 'jmc-water',
    nameEn: 'Water Supply & Pipeline Maintenance (Suggested)',
    nameHi: 'जल प्रदाय एवं पाइपलाइन संधारण (सुझावित)',
    shortCode: 'JMC-WATER',
    jurisdiction: 'Jabalpur Municipal Wards',
    slaVerificationHours: 12,
    slaResolutionHours: 48,
    officialChannelName: 'JMC Water Works / CM Helpline 181',
    officialChannelUrl: 'https://cmhelpline.mp.gov.in/',
    active: true,
  },
  {
    id: 'jmc-sanitation',
    nameEn: 'Solid Waste & Public Sanitation (Suggested)',
    nameHi: 'ठोस अपशिष्ट एवं जन स्वच्छता (सुझावित)',
    shortCode: 'JMC-SWM',
    jurisdiction: 'Jabalpur Municipal Wards',
    slaVerificationHours: 12,
    slaResolutionHours: 36,
    officialChannelName: 'Swachhata / JMC Sanitation Desk',
    officialChannelUrl: 'https://cmhelpline.mp.gov.in/',
    active: true,
  },
  {
    id: 'jmc-streetlights',
    nameEn: 'Streetlight & Public Illumination Cell (Suggested)',
    nameHi: 'पथ प्रकाश संधारण प्रकोष्ठ (सुझावित)',
    shortCode: 'JMC-LIGHT',
    jurisdiction: 'Jabalpur Municipal Wards',
    slaVerificationHours: 24,
    slaResolutionHours: 72,
    officialChannelName: 'JMC Streetlight Helpdesk / CM Helpline 181',
    officialChannelUrl: 'https://cmhelpline.mp.gov.in/',
    active: true,
  },
  {
    id: 'jmc-drainage',
    nameEn: 'Storm Drainage & Sewerage Division (Suggested)',
    nameHi: 'जल निकासी एवं सीवरेज संभाग (सुझावित)',
    shortCode: 'JMC-DRAIN',
    jurisdiction: 'Jabalpur Municipal Wards',
    slaVerificationHours: 12,
    slaResolutionHours: 72,
    officialChannelName: 'JMC Sewerage & Drainage Desk',
    officialChannelUrl: 'https://cmhelpline.mp.gov.in/',
    active: true,
  },
  {
    id: 'mpeb-power',
    nameEn: 'Electricity Distribution Safety Desk (Suggested)',
    nameHi: 'विद्युत वितरण सुरक्षा प्रकोष्ठ (सुझावित)',
    shortCode: 'MPPKVVCL',
    jurisdiction: 'Jabalpur Urban & Rural Feeders',
    slaVerificationHours: 6,
    slaResolutionHours: 24,
    officialChannelName: 'MP Electricity Call Centre 1912',
    officialChannelUrl: 'https://www.mpez.co.in/',
    active: true,
  },
  {
    id: 'mp-pcb',
    nameEn: 'Pollution & Environmental Monitoring Desk (Suggested)',
    nameHi: 'प्रदूषण नियंत्रण एवं पर्यावरण प्रकोष्ठ (सुझावित)',
    shortCode: 'MPPCB',
    jurisdiction: 'Jabalpur Regional Environment Circle',
    slaVerificationHours: 24,
    slaResolutionHours: 96,
    officialChannelName: 'MP Pollution Control Board / CPCB Sameer',
    officialChannelUrl: 'https://mppcb.mp.gov.in/',
    active: true,
  },
  {
    id: 'jabalpur-traffic',
    nameEn: 'Traffic Engineering & Transit Facilities (Suggested)',
    nameHi: 'यातायात संकेत एवं परिवहन सुविधा (सुझावित)',
    shortCode: 'JBP-TRAFFIC',
    jurisdiction: 'Jabalpur Urban Intersections & Transit Corridors',
    slaVerificationHours: 18,
    slaResolutionHours: 72,
    officialChannelName: 'Jabalpur Traffic Police / Smart City Desk',
    officialChannelUrl: 'https://cmhelpline.mp.gov.in/',
    active: true,
  },
  {
    id: 'jmc-parks',
    nameEn: 'Parks, Ghats & Public Spaces Cell (Suggested)',
    nameHi: 'उद्यान, घाट एवं सार्वजनिक स्थल प्रकोष्ठ (सुझावित)',
    shortCode: 'JMC-PARKS',
    jurisdiction: 'Jabalpur Municipal Parks & Ghats',
    slaVerificationHours: 24,
    slaResolutionHours: 120,
    officialChannelName: 'JMC Garden & Recreation Wing',
    officialChannelUrl: 'https://cmhelpline.mp.gov.in/',
    active: true,
  },
  {
    id: 'district-verification',
    nameEn: 'Jurisdiction Verification Queue (NagarFix Review)',
    nameHi: 'क्षेत्राधिकार सत्यापन कतार (नगरफिक्स समीक्षा)',
    shortCode: 'VERIF-QUEUE',
    jurisdiction: 'Multi-agency / Cantonment / Unconfirmed Ownership',
    slaVerificationHours: 24,
    slaResolutionHours: 96,
    officialChannelName: 'MP CM Helpline 181 (General Civic)',
    officialChannelUrl: 'https://cmhelpline.mp.gov.in/',
    active: true,
  },
];

export const DEFAULT_ROUTING_RULES: RoutingRule[] = [
  { id: 'rule-roads', categorySlug: 'roads-and-potholes', departmentId: 'jmc-roads', priority: 10, active: true, updatedAt: '2026-11-01T00:00:00Z' },
  { id: 'rule-water', categorySlug: 'water-supply', departmentId: 'jmc-water', priority: 10, active: true, updatedAt: '2026-11-01T00:00:00Z' },
  { id: 'rule-air', categorySlug: 'air-pollution', departmentId: 'mp-pcb', priority: 10, active: true, updatedAt: '2026-11-01T00:00:00Z' },
  { id: 'rule-garbage', categorySlug: 'garbage-and-solid-waste', departmentId: 'jmc-sanitation', priority: 10, active: true, updatedAt: '2026-11-01T00:00:00Z' },
  { id: 'rule-infra', categorySlug: 'infrastructure-degradation', departmentId: 'jmc-roads', priority: 10, active: true, updatedAt: '2026-11-01T00:00:00Z' },
  { id: 'rule-lights', categorySlug: 'streetlights', departmentId: 'jmc-streetlights', priority: 10, active: true, updatedAt: '2026-11-01T00:00:00Z' },
  { id: 'rule-drainage', categorySlug: 'drainage-and-sewage', departmentId: 'jmc-drainage', priority: 10, active: true, updatedAt: '2026-11-01T00:00:00Z' },
  { id: 'rule-power', categorySlug: 'public-electrical-infrastructure', departmentId: 'mpeb-power', priority: 10, active: true, updatedAt: '2026-11-01T00:00:00Z' },
  { id: 'rule-traffic', categorySlug: 'traffic-signals-and-road-infrastructure', departmentId: 'jabalpur-traffic', priority: 10, active: true, updatedAt: '2026-11-01T00:00:00Z' },
  { id: 'rule-footpaths', categorySlug: 'footpaths-and-accessibility', departmentId: 'jmc-roads', priority: 10, active: true, updatedAt: '2026-11-01T00:00:00Z' },
  { id: 'rule-parks', categorySlug: 'parks-and-public-spaces', departmentId: 'jmc-parks', priority: 10, active: true, updatedAt: '2026-11-01T00:00:00Z' },
  { id: 'rule-transport', categorySlug: 'public-transport-facilities', departmentId: 'jabalpur-traffic', priority: 10, active: true, updatedAt: '2026-11-01T00:00:00Z' },
  { id: 'rule-dumping', categorySlug: 'illegal-dumping', departmentId: 'jmc-sanitation', priority: 10, active: true, updatedAt: '2026-11-01T00:00:00Z' },
  { id: 'rule-noise', categorySlug: 'noise-pollution', departmentId: 'mp-pcb', priority: 10, active: true, updatedAt: '2026-11-01T00:00:00Z' },
  { id: 'rule-sanitation', categorySlug: 'public-sanitation', departmentId: 'jmc-sanitation', priority: 10, active: true, updatedAt: '2026-11-01T00:00:00Z' },
  { id: 'rule-other', categorySlug: 'other-civic-issues', departmentId: 'district-verification', priority: 5, active: true, updatedAt: '2026-11-01T00:00:00Z' },
];

export const VERIFIED_OFFICIAL_LINKS = [
  {
    nameEn: 'MP CM Helpline (181)',
    nameHi: 'म.प्र. सीएम हेल्पलाइन (181)',
    descEn: 'Official state public grievance helpline for Madhya Pradesh.',
    descHi: 'मध्यप्रदेश की आधिकारिक राज्य जन शिकायत हेल्पलाइन।',
    url: 'https://cmhelpline.mp.gov.in/',
    phone: '181',
  },
  {
    nameEn: 'Emergency Response (112)',
    nameHi: 'आपातकालीन सहायता (112)',
    descEn: 'Police, fire, and medical emergencies — NagarFix is NOT an emergency dispatch service.',
    descHi: 'पुलिस, अग्निशमन और चिकित्सा आपातकाल — नगरफिक्स आपातकालीन डिस्पैच सेवा नहीं है।',
    url: 'https://indianhelpline.com/',
    phone: '112',
  },
  {
    nameEn: 'Electricity Fault Helpline (1912)',
    nameHi: 'विद्युत अवरोध हेल्पलाइन (1912)',
    descEn: 'Live wire, transformer spark, and power outage emergency support.',
    descHi: 'टूटे तार, ट्रांसफार्मर चिंगारी और बिजली अवरोध सहायता।',
    url: 'https://www.mpez.co.in/',
    phone: '1912',
  },
];

export function getDepartmentById(id: string): Department {
  return (
    JABALPUR_DEPARTMENTS.find((d) => d.id === id) ??
    JABALPUR_DEPARTMENTS[JABALPUR_DEPARTMENTS.length - 1]
  );
}
