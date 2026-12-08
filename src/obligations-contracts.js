/* ==================================================================
   Obligations: the full signed contracts (26 Nov, review round 1)
   Each contract in obligations-data.js holds the clauses obligations were
   read from. A signed contract is longer than that: these are the standard
   clauses around them, by kind of contract. obFullDoc() merges the two,
   numbered from 1 to the end, so the page beside an obligation reads as
   the executed document. A contract's own clause always wins over a
   standard one with the same number or the same heading.
   {Us}: Lumen Analytics Ltd. {Them}: the other party's short name.
================================================================== */

const OB_DOC_SECTIONS = {
  customer: { 1: 'Definitions', 2: 'The subscription', 3: 'Term and renewal', 4: 'Fees and payment', 5: 'Customer responsibilities', 6: 'Service levels',
    7: 'Support and service reviews', 8: 'Data protection', 9: 'Security', 10: 'Security incidents', 11: 'Intellectual property', 12: 'Insurance',
    13: 'Confidentiality', 14: 'Limitation of liability', 15: 'Termination', 16: 'Effect of termination', 17: 'Notices', 18: 'General', 19: 'Governing law and jurisdiction' },
  supplier: { 1: 'Definitions', 2: 'The services', 3: 'Term and renewal', 4: 'Fees and payment', 5: 'Price changes', 6: 'Service levels', 7: 'Personnel',
    8: 'Customer data', 9: 'Security', 10: 'Intellectual property', 11: 'Insurance', 12: 'Termination', 13: 'Limitation of liability', 14: 'Exit',
    15: 'Confidentiality', 16: 'Dispute resolution', 17: 'General', 18: 'Notices', 19: 'Governing law and jurisdiction' },
  nda: { 1: 'Purpose', 2: 'Confidential Information', 3: 'Obligations', 4: 'Exceptions', 5: 'Disclosure required by law', 6: 'Duration', 7: 'Return or destruction',
    8: 'No obligation to proceed', 9: 'Remedies', 10: 'Notices', 11: 'Governing law and jurisdiction' },
  dpa: { 1: 'Roles', 2: 'Instructions', 3: 'Confidentiality of personnel', 4: 'Security of processing', 5: 'Subprocessors', 6: 'Personal data breaches',
    7: 'Assistance', 8: 'Audits', 9: 'Deletion', 10: 'International transfers', 11: 'Notices', 12: 'Liability', 13: 'Order of precedence', 14: 'Term' },
  reseller: { 1: 'Definitions', 2: 'Appointment and territory', 3: 'Minimum commitment and orders', 4: 'Prices', 5: 'Fees and payment', 6: 'Sales reports and records',
    7: 'Trade marks', 8: 'Confidentiality', 9: 'Liability', 10: 'Term', 11: 'Termination', 12: 'Effect of termination', 13: 'Data protection', 14: 'Anti-bribery', 15: 'Notices', 16: 'Governing law' },
  lease: { 1: 'The premises', 2: 'Definitions', 3: 'Rent', 4: 'Service charge', 5: 'Insurance', 6: 'Use', 7: 'Repair and alterations', 8: 'Term and break',
    9: 'Assignment and underletting', 10: 'Landlord’s covenants', 11: 'Forfeiture', 12: 'Rent review', 13: 'Yielding up', 14: 'Notices', 15: 'Governing law' },
};

/* the standard clauses, by kind: [number, heading, text] */
const OB_DOC_STD = {
  customer: [
    ['1.1', 'Definitions', '“Agreement” means these terms, the Order Form and the Schedules. “Customer Data” means all data the Customer or its users put into the Platform. “Platform” means the {Us} software service described in the Order Form. “Business Day” means a day other than a Saturday, Sunday or public holiday in England.'],
    ['1.2', 'Interpretation', 'Headings do not affect interpretation. “Including” means including without limitation. A reference to a party includes its permitted successors and assigns.'],
    ['2.1', 'Subscription', '{Us} (the Provider) grants {Them} (the Customer) a non-exclusive, non-transferable subscription to use the Platform for its internal business purposes, for the users and modules listed in the Order Form.'],
    ['2.2', 'Affiliates', 'The Customer’s affiliates may use the Platform under this Agreement. The Customer is responsible for their use as if it were its own.'],
    ['3.1', 'Term', 'This Agreement starts on the Effective Date and continues for the initial term in the Order Form.'],
    ['3.3', 'Effect of renewal', 'Each renewal term is on the terms of this Agreement, as changed by any notice validly given under clause 4.'],
    ['4.1', 'Fees', 'The Customer will pay the fees in the Order Form. Fees are exclusive of VAT, which the Customer will pay at the applicable rate.'],
    ['4.2', 'Taxes', 'Each party pays its own taxes, other than VAT on the fees, which the Customer pays.'],
    ['4.5', 'Disputed invoices', 'The Customer may withhold the disputed part of an invoice in good faith and will tell the Provider why within ten (10) Business Days.'],
    ['4.4', 'Invoices', 'The Provider invoices the annual fees in advance, unless the Order Form says otherwise.'],
    ['4.6', 'Late payment', 'If an undisputed invoice is more than thirty (30) days overdue, the Provider may charge interest at four per cent (4%) a year above the Bank of England base rate and, after giving fourteen (14) days’ written notice, suspend access to the Platform.'],
    ['5.1', 'Use', 'The Customer will use the Platform in line with the documentation and applicable law, and will keep its users’ credentials secure.'],
    ['5.2', 'Restrictions', 'The Customer will not copy, modify or reverse engineer the Platform, or use it to build a competing product.'],
    ['6.1', 'Availability', 'The Provider will make the Platform available in line with the service levels in Schedule 2.'],
    ['6.2', 'Service credits', 'Service credits in Schedule 2 are the Customer’s sole financial remedy for a failure to meet the service levels.'],
    ['7.1', 'Support', 'The Provider will provide support by email and through its support portal between 8am and 6pm on Business Days, with the response times in Schedule 2.'],
    ['8.1', 'Data protection', 'Each party will comply with the data protection laws that apply to it. Where the Provider processes personal data for the Customer, the Data Processing Addendum applies.'],
    ['9.2', 'Penetration testing', 'The Provider will have an independent firm test the Platform at least once a year and will fix critical findings within thirty (30) days.'],
    ['9.3', 'Certifications', 'The Provider will maintain ISO/IEC 27001 certification for the Platform for the term.'],
    ['9.1', 'Security', 'The Provider will maintain the technical and organisational security measures described in Schedule 4, and will not materially reduce them during the term.'],
    ['10.3', 'Cooperation', 'The Provider will cooperate with the Customer and any regulator in investigating a Security Incident.'],
    ['10.4', 'Records of incidents', 'The Provider will keep a record of every Security Incident, its effects and the steps taken.'],
    ['10.1', 'Investigation', 'The Provider will investigate any Security Incident, take reasonable steps to contain it, and keep the Customer informed of what it finds.'],
    ['11.1', 'Provider IP', 'The Provider owns the Platform and all intellectual property rights in it. Nothing in this Agreement transfers those rights to the Customer.'],
    ['11.2', 'Customer Data', 'The Customer owns the Customer Data. It grants the Provider a licence to use the Customer Data only to provide the Platform.'],
    ['12.2', 'Insurer rating', 'Each policy will be with an insurer rated at least A- by a recognised rating agency.'],
    ['12.1', 'Cover', 'The Provider will maintain, with reputable insurers, the insurance needed to meet its obligations under this Agreement, including professional indemnity and cyber liability cover.'],
    ['13.1', 'Confidentiality', 'Each party will keep the other’s confidential information confidential, use it only to perform this Agreement, and disclose it only to those who need to know it and are bound by equivalent obligations. These obligations survive for five (5) years after this Agreement ends.'],
    ['14.1', 'Cap', 'Each party’s total liability under this Agreement in any year is limited to the fees paid or payable in the twelve (12) months before the claim.'],
    ['14.2', 'Excluded losses', 'Neither party is liable for loss of profits, revenue, goodwill or anticipated savings, or for any indirect or consequential loss.'],
    ['14.3', 'Unlimited liability', 'Nothing in this Agreement limits liability for death or personal injury caused by negligence, for fraud, or for any liability that cannot be limited by law.'],
    ['15.1', 'Termination for breach', 'Either party may end this Agreement by written notice if the other commits a material breach that it does not remedy within thirty (30) days of being asked to in writing.'],
    ['15.2', 'Insolvency', 'Either party may end this Agreement at once by written notice if the other becomes insolvent or enters administration.'],
    ['16.1', 'Effect of termination', 'When this Agreement ends, the Customer’s right to use the Platform stops. For thirty (30) days the Customer may export its Customer Data, after which the Provider will delete it.'],
    ['17.1', 'Notices', 'A notice under this Agreement must be in writing and sent by email to the addresses in the Order Form. A notice sent before 5pm on a Business Day is received that day.'],
    ['18.1', 'Entire agreement', 'This Agreement is the whole agreement between the parties about its subject and replaces any earlier agreement about it.'],
    ['18.2', 'Variation', 'A change to this Agreement is valid only if it is in writing and signed by both parties.'],
    ['18.3', 'Assignment', 'Neither party may assign this Agreement without the other’s written consent, which will not be unreasonably withheld.'],
    ['19.1', 'Governing law', 'This Agreement is governed by the law of England and Wales, and the courts of England and Wales have exclusive jurisdiction.'],
  ],
  supplier: [
    ['1.1', 'Definitions', '“Agreement” means these terms, the Schedules and any Order Form. “Customer” means {Us}. “Customer Data” means all data the Customer gives the Supplier or that the Supplier creates for the Customer. “Start Date” means the date the Services start, as set out in the Order Form. “Business Day” means a day other than a Saturday, Sunday or public holiday in England.'],
    ['1.2', 'Interpretation', 'Headings do not affect interpretation. “Including” means including without limitation.'],
    ['2.1', 'Appointment', 'The Customer appoints {Them} (the Supplier) to provide the services in Schedule 1 (the Services), and the Supplier accepts the appointment.'],
    ['2.3', 'Changes to the services', 'Either party may ask for a change to the Services. A change is agreed only when both parties sign a change note.'],
    ['2.2', 'Standard of service', 'The Supplier will provide the Services with reasonable skill and care, in line with good industry practice and all applicable laws.'],
    ['3.3', 'Extension', 'The parties may agree in writing to extend this Agreement on the same terms.'],
    ['4.2', 'Invoices', 'The Supplier will invoice in line with Schedule 3. The Customer will pay each undisputed invoice within thirty (30) days of receipt.'],
    ['4.3', 'Disputed invoices', 'The Customer may withhold the disputed part of an invoice in good faith and will tell the Supplier why within ten (10) Business Days.'],
    ['5.1', 'Price changes', 'Fees may change only as this Agreement allows. Any change takes effect from the next annual fee date and applies to new orders only.'],
    ['5.2', 'Benchmarking', 'Once in each contract year the Customer may ask for the fees to be compared with those for similar services in the market, and the parties will discuss the result in good faith.'],
    ['6.2', 'Measurement', 'The Supplier will measure its performance against the service levels and keep records the Customer may inspect on reasonable notice.'],
    ['7.1', 'Personnel', 'The Supplier will use suitably skilled and vetted staff, and will remove any person the Customer reasonably objects to.'],
    ['8.1', 'Customer Data', 'The Supplier will use the Customer Data only to provide the Services, keep it secure, and process any personal data in it only on the Customer’s written instructions.'],
    ['9.1', 'Security', 'The Supplier will maintain security measures no less protective than ISO/IEC 27001 and will tell the Customer within twenty-four (24) hours of becoming aware of any breach affecting Customer Data.'],
    ['10.1', 'Intellectual property', 'Each party keeps its own intellectual property. The Customer owns all deliverables made specifically for it, once paid for.'],
    ['11.1', 'Cover', 'The Supplier will maintain public liability, employer’s liability and professional indemnity insurance with reputable insurers for the term and for six (6) years after it.'],
    ['12.2', 'Termination for breach', 'Either party may end this Agreement by written notice if the other commits a material breach that it does not remedy within thirty (30) days of being asked to in writing.'],
    ['12.3', 'Insolvency', 'Either party may end this Agreement at once by written notice if the other becomes insolvent.'],
    ['13.1', 'Cap', 'Each party’s total liability in any year is limited to one hundred and fifty per cent (150%) of the fees paid or payable in that year.'],
    ['13.2', 'Excluded losses', 'Neither party is liable for loss of profits or for indirect or consequential loss. Nothing limits liability for death or personal injury caused by negligence, or for fraud.'],
    ['14.2', 'Exit plan', 'Within three (3) months of the Start Date the Supplier will give the Customer an exit plan, and will keep it up to date each year.'],
    ['14.1', 'Exit', 'On termination the Supplier will give the Customer the reasonable help it needs to move the Services to itself or to a new supplier, at the rates in Schedule 3.'],
    ['15.1', 'Confidentiality', 'Each party will keep the other’s confidential information confidential and use it only to perform this Agreement. These obligations survive for five (5) years after this Agreement ends.'],
    ['16.1', 'Dispute resolution', 'The parties will try to settle any dispute through their account managers, then their senior executives, within twenty (20) Business Days, before starting proceedings.'],
    ['17.1', 'Entire agreement', 'This Agreement is the whole agreement between the parties about its subject.'],
    ['17.2', 'Variation', 'A change to this Agreement is valid only if it is in writing and signed by both parties.'],
    ['17.3', 'Subcontracting', 'The Supplier may not subcontract any part of the Services without the Customer’s written consent, and remains responsible for its subcontractors.'],
    ['18.1', 'Notices', 'Notices must be in writing and sent by email to the addresses in the Order Form.'],
    ['19.1', 'Governing law', 'This Agreement is governed by the law of England and Wales, and the courts of England and Wales have exclusive jurisdiction.'],
  ],
  reseller: [
    ['1.1', 'Definitions', '“Provider” means {Us}. “Reseller” means {Them}. “Territory” means Sweden, Norway, Denmark and Finland. “Subscription” means a subscription to the Platform sold by the Reseller to an end customer in the Territory.'],
    ['2.2', 'Reseller’s role', 'The Reseller buys Subscriptions from the Provider and resells them in its own name. It is not the Provider’s agent and may not bind the Provider.'],
    ['3.1', 'Orders', 'The Reseller places each order through the partner portal. An order is accepted when the Provider confirms it in writing.'],
    ['4.1', 'Reseller price', 'The Reseller pays the list price less the discount in Schedule 1. The Reseller sets its own resale prices.'],
    ['5.2', 'Late payment', 'Late payments carry interest at four per cent (4%) a year above the Bank of England base rate.'],
    ['6.1', 'Records', 'The Reseller will keep complete records of every Subscription sold for three (3) years and let the Provider inspect them on ten (10) Business Days’ notice.'],
    ['7.1', 'Trade marks', 'The Reseller may use the Provider’s trade marks only to market Subscriptions in the Territory, in line with the Provider’s brand guidelines.'],
    ['8.1', 'Confidentiality', 'Each party will keep the other’s confidential information confidential and use it only to perform this Agreement, for the term and three (3) years after it.'],
    ['9.1', 'Liability', 'Each party’s total liability in any contract year is limited to the amounts paid and payable under this Agreement in that year. Neither party is liable for indirect or consequential loss.'],
    ['10.1', 'Term', 'This Agreement runs for three (3) years from 1 July 2025 and then renews for one (1) year at a time unless either party gives ninety (90) days’ notice.'],
    ['11.1', 'Termination', 'Either party may end this Agreement for a material breach not remedied within thirty (30) days of written notice.'],
    ['12.1', 'Effect of termination', 'End customers keep their Subscriptions until the end of their current term, and the Provider may serve them directly.'],
    ['13.1', 'Data protection', 'Each party is a separate controller of the end-customer contact data it holds, and will comply with the data protection laws that apply to it.'],
    ['14.1', 'Anti-bribery', 'The Reseller will comply with the Bribery Act 2010 and will not offer anything of value to win a sale.'],
    ['16.1', 'Governing law', 'This Agreement is governed by the law of England and Wales.'],
  ],
  nda: [
    ['2', 'Confidential Information', '“Confidential Information” means all information, in any form, that one party (the Discloser) gives the other (the Recipient) in connection with the Purpose, including business plans, pricing, product roadmaps, customer information and source code.'],
    ['3', 'Obligations', 'The Recipient will keep the Discloser’s Confidential Information secure using at least the care it uses for its own, use it only for the Purpose, and disclose it only to its employees, officers and professional advisers who need to know it and are bound by obligations at least as protective as these.'],
    ['4', 'Exceptions', 'These obligations do not apply to information that is or becomes public other than through the Recipient’s breach, that the Recipient already had without restriction, or that it develops independently.'],
    ['5', 'Disclosure required by law', 'The Recipient may disclose Confidential Information if the law or a regulator requires it, after telling the Discloser, where it lawfully can, so that it can seek protection.'],
    ['9', 'Remedies', 'Damages may not be an adequate remedy for a breach of this Agreement, and the Discloser may seek an injunction or other equitable relief.'],
    ['11', 'Governing law', 'This Agreement is governed by the law of England and Wales, and the courts of England and Wales have exclusive jurisdiction.'],
  ],
  dpa: [
    ['1', 'Roles', 'The Customer is the controller of Customer Personal Data and the Provider processes it as the Customer’s processor, only on the Customer’s documented instructions.'],
    ['2.2', 'Unlawful instructions', 'The Provider will tell the Customer at once if, in its opinion, an instruction breaks data protection law.'],
    ['4.2', 'Review of measures', 'The Provider will review its security measures at least once a year and update them to keep pace with the risks and the state of the art.'],
    ['5', 'Subprocessors', 'The Provider may use the subprocessors listed in Annex 3. It will impose on each subprocessor obligations no less protective than this Addendum and remains liable for their performance.'],
    ['7.2', 'Records', 'The Provider will keep a record of its processing activities for the Customer and make it available on request.'],
    ['8', 'Audits', 'The Provider will make available the information needed to show compliance with this Addendum and allow audits by the Customer or its auditor on reasonable notice, once a year.'],
    ['10.2', 'Transfer mechanism', 'Where a transfer is allowed, the parties will use the UK International Data Transfer Addendum or another mechanism approved under data protection law.'],
    ['11', 'Notices', 'Notices under this Addendum go by email to the data protection officers named in Annex 1.'],
    ['14', 'Term', 'This Addendum lasts for as long as the Provider processes Customer Personal Data, and ends when that data has been deleted under clause 9.'],
    ['2', 'Instructions', 'The Provider will process Customer Personal Data only on the Customer’s documented instructions, including as set out in the Agreement and Annex 1, unless the law requires otherwise.'],
    ['3', 'Confidentiality of personnel', 'The Provider will ensure that everyone it authorises to process Customer Personal Data is bound by a duty of confidentiality.'],
    ['4', 'Security of processing', 'The Provider will implement the technical and organisational measures in Annex 2 to protect Customer Personal Data against accidental or unlawful destruction, loss, alteration or disclosure.'],
    ['6', 'Personal data breaches', 'The Provider will notify the Customer without undue delay after becoming aware of a Personal Data Breach, and give it the information it needs to meet its own obligations.'],
    ['7', 'Assistance', 'The Provider will help the Customer, at the Customer’s reasonable cost, to respond to requests from data subjects and to carry out data protection impact assessments.'],
    ['10', 'International transfers', 'The Provider will not transfer Customer Personal Data outside the United Kingdom and the European Economic Area without the Customer’s prior written consent and an approved transfer mechanism.'],
    ['13', 'Order of precedence', 'If this Addendum conflicts with the Agreement on the protection of personal data, this Addendum prevails.'],
  ],
  lease: [
    ['2.1', 'Definitions', '“Landlord” means {Them}. “Tenant” means {Us}. “Premises” means the property described in clause 1. “Quarter Days” means 25 March, 24 June, 29 September and 25 December.'],
    ['3.2', 'Interest', 'If rent is not paid within fourteen (14) days of its due date, the Tenant will pay interest at four per cent (4%) a year above the Bank of England base rate from the due date until payment.'],
    ['4.1', 'Service charge', 'The Tenant will pay a fair proportion of the cost of services the Landlord provides to the building, as set out in Schedule 2.'],
    ['5.1', 'Insurance', 'The Landlord will insure the building against the insured risks for its full reinstatement cost, and the Tenant will repay a fair proportion of the premium.'],
    ['6.1', 'Use', 'The Tenant may use the Premises only as offices within Class E of the Town and Country Planning (Use Classes) Order 1987.'],
    ['7.1', 'Repair', 'The Tenant will keep the interior of the Premises in good and substantial repair and condition, fair wear and tear excepted.'],
    ['7.2', 'Alterations', 'The Tenant may make internal, non-structural alterations with the Landlord’s consent, which will not be unreasonably withheld.'],
    ['8.1', 'Term', 'The term is ten (10) years from and including 24 June 2022.'],
    ['8.3', 'Effect of break', 'If the Tenant ends this Lease under clause 8.2, the Landlord will repay any rent paid for the period after the Break Date within twenty (20) Business Days.'],
    ['9.1', 'Assignment', 'The Tenant may assign the whole of the Premises with the Landlord’s consent, which will not be unreasonably withheld.'],
    ['10.1', 'Quiet enjoyment', 'The Landlord will allow the Tenant to occupy the Premises without interruption by the Landlord or anyone claiming through it.'],
    ['11.1', 'Forfeiture', 'If rent is unpaid for twenty-one (21) days after it is due, or the Tenant materially breaches this Lease, the Landlord may re-enter the Premises and end this Lease.'],
    ['12.1', 'Rent review', 'The rent will be reviewed to open market rent on 24 June 2027. The reviewed rent will not be less than the rent before the review.'],
    ['13.1', 'Yielding up', 'At the end of the term the Tenant will give the Premises back in the condition this Lease requires, with its fixtures removed and any damage made good.'],
    ['15', 'Governing law', 'This Lease is governed by the law of England and Wales.'],
  ],
};
/* sections that can fill a gap, so numbering runs without a break */
const OB_DOC_FILL = [
  ['Force majeure', 'Neither party is liable for a delay or failure caused by events beyond its reasonable control, if it tells the other promptly and does what it reasonably can to limit the effect.'],
  ['Anti-bribery', 'Each party will comply with the Bribery Act 2010 and keep adequate procedures to prevent bribery by anyone acting for it.'],
  ['Publicity', 'Neither party will announce this Agreement or use the other’s name in marketing without the other’s written consent.'],
  ['Waiver', 'A delay in exercising a right is not a waiver of it. A waiver is valid only if it is in writing.'],
  ['Severance', 'If any part of this Agreement is found invalid, the rest stays in force, and the parties will agree a valid replacement as close as possible to the original.'],
  ['Third-party rights', 'No one other than the parties has any right to enforce any term of this Agreement.'],
  ['Counterparts', 'This Agreement may be signed in counterparts, including by electronic signature, each of which is an original.'],
];
/* who signed for the other side */
const OB_SIGS = { 'brightline-hsa': 'Daniel Price, Chief Commercial Officer', 'ostrava-msa': 'Petra Novotná, Head of Vendor Management', 'ostrava-dpa': 'Petra Novotná, Head of Vendor Management',
  'northwind-nda': 'Sam Whitlock, Partnerships Director', 'calder-reseller': 'Erik Lindqvist, Managing Director', 'halden-dcs': 'Fiona Marsh, Contracts Manager',
  'trellis-msa': 'Dr Anil Mehta, Chief Information Officer', 'marlow-msa': 'Claire Dobson, Chief Procurement Officer', 'fernhill-lease': 'Jonathan Hale, Director',
  'vantage-sow': 'Ruth Adeyemi, Engagement Partner', 'pellucid-msa': 'Tom Barker, Client Services Director', 'arden-msa': 'Helen Shaw, General Counsel',
  'cobalt-psa': 'Mark Ellison, Operations Director', 'sentinel-dpa': 'Priya Desai, Data Protection Officer', 'harbor-msa': 'Laura Kent, General Counsel',
  'granite-fsa': 'Gareth Owen, Account Director' };
/* which standard set a contract takes */
const obDocKind = (ct) => /Partner/.test(ct.kind) ? 'reseller' : /Lease/.test(ct.kind) ? 'lease' : /NDA/.test(ct.kind) ? 'nda' : /Data Processing/.test(ct.name) ? 'dpa'
  : /Customer/.test(ct.kind) ? 'customer' : 'supplier';
/* clause numbers in reading order: 3.2 before 14.3, schedules last */
const obNoKey = (no) => /^Sch/.test(no) ? [1000 + (+String(no).replace(/\D/g, '') || 0), 0] : String(no).split('.').map(Number).concat(0).slice(0, 2);
const obNoCmp = (a, b) => { const x = obNoKey(a), y = obNoKey(b); return x[0] - y[0] || x[1] - y[1]; };
const obTop = (no) => /^Sch/.test(no) ? no : String(no).split('.')[0];

/* the whole contract, as sections of clauses (review round 2: no gaps, no repeated titles, no clause under the wrong heading)
   - a contract's own clauses keep their numbers: obligations cite them
   - a section with own clauses takes the contract's own title (ct.sections), or its whole-section clause's heading, or the standard title
   - standard clauses join a section only under the standard title, renumbered to the lowest free sub-numbers
   - every number from 1 to the last is a section; a gap takes a filler section */
const obFullCache = {};
function obFullDoc(ct) {
  if (obFullCache[ct.id]) return obFullCache[ct.id];
  const kind = obDocKind(ct), sect = OB_DOC_SECTIONS[kind] || {};
  const us = ct.us || 'Customer';
  const fill = (t) => t.replace(/\{Us\}/g, 'Lumen Analytics Ltd').replace(/\{Them\}/g, ct.party).replace(/\bthe Customer\b/g, 'the ' + us).replace(/\bCustomer\b/g, us);
  const own = ct.clauses;
  const ownHeads = new Set(own.map(c => c.head.toLowerCase()));
  const tops = new Map();
  for (const c of own) { const t = obTop(c.no); if (!tops.has(t)) tops.set(t, []); tops.get(t).push(c); }
  const std = new Map();
  for (const [no, head, text] of (OB_DOC_STD[kind] || [])) {
    if (ownHeads.has(head.toLowerCase())) continue;
    if (ct.omit?.includes(head)) continue;   // the contract says this in its own words
    if (head === 'Notices' && own.some(c => /^notices$|addresses for notices/i.test(c.head))) continue;
    const t = obTop(no); if (!std.has(t)) std.set(t, []); std.get(t).push({ no, head, text: fill(text), obs: [], std: true });
  }
  const nums = [...new Set([...tops.keys(), ...std.keys()].filter(t => !/^Sch/.test(t)).map(Number))];
  const last = Math.max(...nums);
  const used = new Set(), out = [];
  let filler = 0;
  for (let n = 1; n <= last; n++) {
    const t = String(n), mine = tops.get(t) || [], whole = mine.find(c => !/[.]/.test(c.no));
    const ov = ct.sections?.[n], ovT = Array.isArray(ov) ? ov[0] : ov, keep = Array.isArray(ov) && ov[1];
    let title = ovT || (whole ? whole.head : null) || sect[n] || mine[0]?.head || null;
    let rows = [...mine];
    const stdOk = !whole && sect[n] && (keep || (!ovT && title === sect[n]));
    if (stdOk && std.has(t)) {
      /* the standard clauses take the lowest free numbers in the section */
      const taken = new Set(mine.map(c => c.no)); let k = 1;
      for (const c of std.get(t)) { if (!/[.]/.test(c.no)) { if (!mine.length) rows.push(c); continue; }
        while (taken.has(`${t}.${k}`)) k++; taken.add(`${t}.${k}`); rows.push({ ...c, no: `${t}.${k}` }); }
    }
    if (!rows.length || (title && used.has(title.toLowerCase()) && !mine.length)) {
      /* nothing here, or a repeat: a filler section keeps the numbering whole */
      let f; do { f = OB_DOC_FILL[filler++ % OB_DOC_FILL.length]; } while (used.has(f[0].toLowerCase()) && filler < 40);
      title = f[0]; rows = [{ no: `${t}.1`, head: f[0], text: f[1], obs: [], std: true }];
    }
    used.add(String(title).toLowerCase());
    rows.sort((a, b) => obNoCmp(a.no, b.no));
    out.push({ t: 'h2', v: `${n}. ${title}` });
    rows.forEach(c => out.push({ t: 'clause', c }));
  }
  /* schedules last */
  for (const [t, mine] of tops) if (/^Sch/.test(t)) { out.push({ t: 'h2', v: `${t.replace(/^Sch\.?\s*/, 'Schedule ')} · ${mine[0].head}` }); mine.forEach(c => out.push({ t: 'clause', c })); }
  return (obFullCache[ct.id] = out);
}
