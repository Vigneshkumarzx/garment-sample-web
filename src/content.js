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
    title: 'AQL 2.5 optical & metal-detection QC',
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

// OEM / ODM lines. MOQ, lead time and measurements: PLACEHOLDER, confirm with the factory.
export const LINES = [
  {
    id: 'heavyweight',
    code: 'L-01',
    title: 'Heavyweight Oversized Tees',
    spec: 'Boxy, drop-shoulder blocks in 3-end French terry and compact heavy jersey',
    moq: '500',
    lead: '18',
    gsm: '240–280',
    swatch: { type: 'terry', color: '#3B3E44', name: 'French terry · 3-end loop-back', mag: '×14' },
    blueprint: { code: 'L-01 BOXY', block: 'boxy', chest: '61 cm', length: '72 cm', rib: '2.5 cm' },
    rfq: { fabric: 'french-terry', gsm: 260 },
  },
  {
    id: 'basics',
    code: 'L-02',
    title: 'Supima & Organic Essentials',
    spec: 'Supima® and GOTS organic combed ring-spun yarns, compacted for low torque',
    moq: '500',
    lead: '18',
    gsm: '160–200',
    swatch: { type: 'jersey', color: '#EFEAE0', name: 'Single jersey · 40s combed', mag: '×18' },
    blueprint: { code: 'L-02 REGULAR', block: 'regular', chest: '53 cm', length: '71 cm', rib: '2.0 cm' },
    rfq: { fabric: 'single-jersey', gsm: 180 },
  },
  {
    id: 'performance',
    code: 'L-03',
    title: 'Performance Dry-Fit & Jacquard',
    spec: 'Moisture-wicking piqué mesh and engineered jacquards, raglan athletic block',
    moq: '500',
    lead: '18',
    gsm: '140–180',
    swatch: { type: 'pique', color: '#9DAB93', name: 'Piqué mesh · honeycomb tuck', mag: '×12' },
    blueprint: { code: 'L-03 ATHLETIC', block: 'athletic', raglan: true, chest: '51 cm', length: '70 cm', rib: '1.8 cm' },
    rfq: { fabric: 'pique', gsm: 160 },
  },
  {
    id: 'private-label',
    code: 'L-04',
    title: 'Private-Label Finishing & Packaging',
    spec: 'Woven satin neck labels, hang tags, embroidery, folded and polybagged to your retail spec',
    moq: '500',
    lead: '18',
    gsm: 'Satin · 50D',
    gsmLabel: 'Label weave',
    swatch: { type: 'satin', color: '#C2694A', name: 'Woven satin damask label', mag: '×8' },
    blueprint: { code: 'L-04 LABEL', block: 'label', width: '50 mm', height: '30 mm', margin: '2 mm' },
    rfq: { fabric: 'single-jersey', gsm: 200, customs: ['Private woven neck label', 'Embroidery'] },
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
