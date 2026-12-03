// All B2B copy and data in one place.
// Figures marked PLACEHOLDER must be confirmed by the factory before launch.

export const STATS = [
  { label: 'Sewing stations', value: '180+', unit: 'online' },
  { label: 'Monthly capacity', value: '50,000+', unit: 'pcs' },
  { label: 'QC standard', value: 'AQL 2.5', unit: 'export' },
  { label: 'Lead time', value: '15–21', unit: 'days' },
];

// Shown as plain text badges, never as drawn copies of the certifiers' logos.
// Confirm every certificate is current before launch.
export const CERTS = [
  { id: 'gots', name: 'GOTS', detail: 'Global Organic Textile Standard' },
  { id: 'oeko', name: 'OEKO-TEX®', detail: 'Standard 100' },
  { id: 'sedex', name: 'SEDEX SMETA', detail: '4-Pillar audited' },
  { id: 'iso', name: 'ISO 9001:2015', detail: 'Quality management' },
  { id: 'zld', name: 'ZLD', detail: 'Zero Liquid Discharge' },
];

// Factory pillars. Equipment brands and figures: PLACEHOLDER, confirm with the factory.
export const FLOOR = [
  {
    id: 'knitting',
    k: '01',
    title: 'Circular knitting',
    kit: '24 circular knitting machines · Mayer & Cie / Terrot',
    metric: '8,500',
    unit: 'kg / day',
    metricLabel: 'Greige fabric output',
    specs: ['Single jersey to interlock', '160–320 GSM', 'Yarn lot traceability'],
  },
  {
    id: 'dyehouse',
    k: '02',
    title: 'ZLD eco dye house',
    kit: 'Soft-flow eco dyeing · compactor finishing',
    metric: '< 1.5%',
    unit: 'shrinkage',
    metricLabel: 'Residual, after compacting',
    specs: ['ZLD effluent treatment plant', 'Bio-enzyme & silicone wash', 'Lab-dip approval loop'],
  },
  {
    id: 'sewing',
    k: '03',
    title: 'Automated cutting & 180+ Juki lines',
    kit: 'CAD pattern grading · Gerber auto-spreading · Juki / Brother',
    metric: '50,000+',
    unit: 'pcs / month',
    metricLabel: 'Finished garments',
    specs: ['180+ lockstitch & flatlock machines', 'Twin-needle hems, taped shoulders', 'Line balancing per style'],
  },
  {
    id: 'qc',
    k: '04',
    title: 'Laser & metal-detection QC',
    kit: 'GSM, pilling and rub-fastness lab · needle-detector conveyor',
    metric: 'AQL 2.5',
    unit: 'export',
    metricLabel: 'Final inspection standard',
    specs: ['4-point fabric inspection', 'Metal detection before carton', 'Third-party inspection ready'],
  },
];

export const TAGS = [
  {
    k: '01',
    title: '160–320 GSM Custom Knitting',
    body: 'Single jersey, piqué, interlock and French terry knitted in-house to your weight and hand-feel.',
    meta: 'Circular knitting · in-house', // PLACEHOLDER
  },
  {
    k: '02',
    title: 'OEKO-TEX® & GOTS Certified Dyeing',
    body: 'Reactive and low-impact dyes in a certified wet-processing unit, with batch paperwork for your compliance team.',
    meta: 'Certificates on request',
  },
  {
    k: '03',
    title: '50,000+ Units / Month Capacity',
    body: 'Automated cutting and parallel sewing lines take a reorder from approved sample to bulk without re-queuing.',
    meta: 'Cut · sew · finish · pack',
  },
  {
    k: '04',
    title: '< 1.5% Shrinkage Tolerance',
    body: 'Compacted and pre-shrunk at the mill, then wash-tested per lot before a single panel is cut.',
    meta: 'Tested per dye lot',
  },
];

// Lab dips shown on the 3D cloth. Shade names, not Pantone® codes:
// real TCX references are matched per brief, never guessed here.
export const SWATCHES = [
  { id: 'ivory', name: 'Ivory', hex: '#EFEAE0', recipe: 'Optic-free natural, enzyme scoured' },
  { id: 'sage', name: 'Sage', hex: '#9DAB93', recipe: 'Low-impact reactive, two-bath' },
  { id: 'charcoal', name: 'Charcoal', hex: '#3B3E44', recipe: 'Reactive black, cold-pad batch' },
  { id: 'terracotta', name: 'Terracotta', hex: '#C2694A', recipe: 'Reactive red-brown, exhaust dyed' },
];

export const FINISHES = [
  {
    id: 'enzyme',
    name: 'Bio-enzyme',
    note: 'Cellulase polish removes surface fuzz for a clean, matte face that resists pilling.',
    uniforms: { sheen: 0.7, fuzz: 0.25, mottle: 0 },
  },
  {
    id: 'silicone',
    name: 'Bio-silicone',
    note: 'A biodegradable softener for a fluid drape and a soft sheen buyers feel on first touch.',
    uniforms: { sheen: 1.6, fuzz: 0.6, mottle: 0 },
  },
  {
    id: 'pigment',
    name: 'Pigment wash',
    note: 'Garment-washed pigment for a broken-in, uneven shade on vintage and streetwear lines.',
    uniforms: { sheen: 0.55, fuzz: 1.2, mottle: 1 },
  },
];

export const LINES = [
  {
    id: 'heavyweight',
    title: 'Heavyweight Oversized Streetwear Tees',
    spec: '240–280 GSM · boxy and drop-shoulder blocks',
    moq: '500 pcs / colour', // PLACEHOLDER
    lead: '15–21 days',
    swatch: '#3B3E44',
    fabric: 'single-jersey',
    gsm: 260,
    visual: 'tee-boxy',
  },
  {
    id: 'basics',
    title: 'Supima & Organic Basic Essentials',
    spec: '160–200 GSM · Supima® and GOTS organic yarns',
    moq: '1,000 pcs / style', // PLACEHOLDER
    lead: '15–21 days',
    swatch: '#EFEAE0',
    fabric: 'single-jersey',
    gsm: 180,
    visual: 'tee',
  },
  {
    id: 'performance',
    title: 'Performance Dry-Fit & Jacquard Knits',
    spec: 'Moisture-wicking mesh and engineered jacquards',
    moq: '1,000 pcs / style', // PLACEHOLDER
    lead: '15–21 days',
    swatch: '#9DAB93',
    fabric: 'interlock',
    gsm: 160,
    visual: 'tee-jacquard',
  },
  {
    id: 'private-label',
    title: 'Custom Private-Label Packaging & Embroidery',
    spec: 'Woven labels, hang tags, polybags and embroidery',
    moq: '500 pcs / order', // PLACEHOLDER
    lead: '15–21 days',
    swatch: '#C2694A',
    fabric: 'single-jersey',
    gsm: 240,
    visual: 'label',
  },
];

export const FABRICS = [
  { id: 'single-jersey', name: 'Single jersey' },
  { id: 'french-terry', name: 'French terry' },
  { id: 'pique', name: 'Piqué' },
  { id: 'interlock', name: 'Interlock' },
  { id: 'rib', name: 'Rib' },
];

export const VOLUMES = ['500–2,000 pcs', '2,000–10,000 pcs', '10,000+ pcs · container load'];

export const EMBELLISHMENTS = ['Screen print', 'HD puff print', 'Embroidery', 'DTG', 'Private woven neck label'];

export const PRICE_BASIS = ['FOB', 'Ex-factory'];

export const RFQ_EMAIL = 'rfq@weft.example'; // PLACEHOLDER
