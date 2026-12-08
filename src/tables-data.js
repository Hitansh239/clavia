/* ==================================================================
   Review tables: what they start with (19 Nov)

   A review table asks the same questions of many documents: one row a
   document, one column a question, every answer tied to the passage it
   came from. The tables share the cast and the matters of the rest of
   the app: Northwind is the acquisition in the Vault, the DPAs and the
   supplier paper are the same files.

   A cell is [answer, where it is, the words it rests on]. A tag column
   lists its answers with the colour each one carries; colour is only
   used where it means something (a risk, a right to walk away).

   Bump RT_SEED_V when this changes shape, so a saved copy is refreshed.
================================================================== */
const RT_SEED_V = 1;

/* the answers a tag column can give, and how loud each one is */
const RT_TONE = { red: '#B4412E', amber: '#A86A12', green: '#3A8457', blue: '#4F6E9C', grey: '#8C877F' };

/* The review templates: the questions the team has already refined,
   ready to be asked of a new set of documents. */
const RT_TEMPLATES = [
  { id: 'tpl-mna', short: 'change of control', name: 'M&A diligence: change of control', area: 'Corporate', used: 14,
    description: 'What happens to each contract if the company is bought: consent, termination rights, assignment, exclusivity.',
    re: /\b(acqui|m&a|merger|diligence|data ?room|change of control|target|deal)/i,
    cols: [
      { key: 'cp', label: 'Counterparty', type: 'text', q: 'Who is the other party to the agreement?' },
      { key: 'type', label: 'Agreement type', type: 'tag', q: 'What kind of agreement is this?',
        opts: { Customer: 'grey', Supplier: 'grey', Licence: 'grey', Partner: 'grey', Lease: 'grey', Amendment: 'grey' } },
      { key: 'coc', label: 'Change of control', type: 'tag', q: 'What happens to this agreement if the company is acquired?',
        opts: { 'Terminate right': 'red', 'Consent required': 'amber', 'Notice only': 'blue', None: 'green' } },
      { key: 'asg', label: 'Assignment', type: 'tag', q: 'Can the agreement be assigned without the other party’s consent?',
        opts: { 'Consent required': 'amber', 'Free to affiliates': 'green', Free: 'green', 'Not stated': 'grey' } },
      { key: 'exp', label: 'Expiry', type: 'date', q: 'When does the current term end, and does it renew?' },
      { key: 'cap', label: 'Liability cap', type: 'text', q: 'What is the cap on the company’s liability?' },
      { key: 'law', label: 'Governing law', type: 'text', q: 'Which law governs the agreement?' },
      { key: 'exc', label: 'Exclusivity', type: 'yesno', q: 'Does it give exclusivity, or restrict who the company may sell to?' },
    ] },
  { id: 'tpl-commercial', short: 'key terms', name: 'Commercial contracts: key terms', area: 'Commercial', used: 31,
    description: 'Term, renewal, notice, liability and governing law across signed customer and supplier paper.',
    re: /\b(msa|commercial|customer|key terms|renewal|contract)/i,
    cols: [
      { key: 'cp', label: 'Counterparty', type: 'text', q: 'Who is the other party to the agreement?' },
      { key: 'exp', label: 'Expiry', type: 'date', q: 'When does the current term end?' },
      { key: 'renew', label: 'Renewal', type: 'tag', q: 'Does the agreement renew automatically?',
        opts: { 'Renews automatically': 'amber', 'Ends unless renewed': 'green', 'Not stated': 'grey' } },
      { key: 'notice', label: 'Notice to end', type: 'text', q: 'How much notice is needed to end it or stop a renewal?' },
      { key: 'cap', label: 'Liability cap', type: 'text', q: 'What is the cap on our liability?' },
      { key: 'law', label: 'Governing law', type: 'text', q: 'Which law governs the agreement?' },
    ] },
  { id: 'tpl-dpa', short: 'breach notice and audits', name: 'DPA review against our playbook', area: 'Privacy', used: 9,
    description: 'Breach notice, audits, sub-processor changes and transfers, each checked against the DPA playbook.',
    re: /\b(dpa|data processing|gdpr|privacy|personal data|sub-?processor)/i,
    cols: [
      { key: 'cp', label: 'Counterparty', type: 'text', q: 'Who is the customer?' },
      { key: 'breach', label: 'Breach notice', type: 'text', q: 'How quickly must we notify a personal data breach?' },
      { key: 'audit', label: 'Audit rights', type: 'text', q: 'What audit rights does the customer have?' },
      { key: 'subp', label: 'Sub-processor changes', type: 'text', q: 'How do we tell the customer about a new sub-processor, and can they object?' },
      { key: 'pb', label: 'Against DPA playbook', type: 'playbook', playbook: 'dpa', q: 'Do the breach notice and audit terms meet our DPA playbook?',
        opts: { Meets: 'green', 'Within fallback': 'amber', Outside: 'red' } },
    ] },
  { id: 'tpl-lease', short: 'breaks and renewals', name: 'Lease review', area: 'Real estate', used: 6,
    description: 'Expiry, breaks, rent and rent reviews across the property portfolio.',
    re: /\b(lease|landlord|tenant|premises|property|office)/i,
    cols: [
      { key: 'cp', label: 'Landlord', type: 'text', q: 'Who is the landlord?' },
      { key: 'exp', label: 'Expiry', type: 'date', q: 'When does the lease end?' },
      { key: 'brk', label: 'Break option', type: 'text', q: 'Is there a break option, when, and on what notice?' },
      { key: 'rent', label: 'Rent', type: 'number', q: 'What is the current annual rent?' },
      { key: 'review', label: 'Next rent review', type: 'date', q: 'When is the next rent review?' },
    ] },
  { id: 'tpl-nda', short: 'key terms', name: 'NDA review', area: 'Commercial', used: 22,
    description: 'Who is bound, for how long, and what else the NDA restricts.',
    re: /\b(nda|non-?disclosure|confidential)/i,
    cols: [
      { key: 'cp', label: 'Counterparty', type: 'text', q: 'Who is the other party?' },
      { key: 'mutual', label: 'Mutual', type: 'yesno', q: 'Do both parties disclose and both owe confidentiality?' },
      { key: 'period', label: 'Confidentiality period', type: 'text', q: 'How long does confidentiality last?' },
      { key: 'nonsol', label: 'Non-solicit', type: 'yesno', q: 'Does it stop either party hiring the other’s staff?' },
      { key: 'law', label: 'Governing law', type: 'text', q: 'Which law governs it?' },
    ] },
  { id: 'tpl-supplier', short: 'renewals', name: 'Supplier renewals', area: 'Procurement', used: 11,
    description: 'Which supplier contracts renew, when to give notice, and where prices can change.',
    re: /\b(supplier|procure|vendor|purchas|hosting)/i,
    cols: [
      { key: 'cp', label: 'Supplier', type: 'text', q: 'Who is the supplier?' },
      { key: 'renew', label: 'Renewal', type: 'text', q: 'When does it renew, and for how long?' },
      { key: 'notice', label: 'Notice to stop', type: 'date', q: 'By when must we give notice to stop it renewing?' },
      { key: 'price', label: 'Price changes', type: 'text', q: 'Can the supplier raise prices, and how?' },
      { key: 'cap', label: 'Liability cap', type: 'text', q: 'What is the cap on the supplier’s liability?' },
    ] },
];

/* What a column asks when it is added by name. The answers for a document
   the seed already knows come from that document; any other document gets
   one of these, so a demo with your own files still fills in. */
const RT_SUBJECTS = [
  { key: 'law', re: /governing law|which law|jurisdiction|law govern/i, label: 'Governing law', type: 'text',
    q: 'Which law governs the agreement?', pool: [
      ['England and Wales', 'Governing law', 'This Agreement and any dispute arising out of it are governed by the laws of England and Wales.'],
      ['New York', 'Governing law', 'This Agreement shall be governed by the laws of the State of New York.'],
      ['Delaware', 'Governing law', 'This Agreement is governed by the laws of the State of Delaware, without regard to its conflict of laws rules.'],
      ['Ireland', 'Governing law', 'This Agreement is governed by the laws of Ireland and the parties submit to the courts of Dublin.']] },
  { key: 'tfc', re: /terminat\w* for convenience|terminate (?:early|at will)|walk away|exit early/i, label: 'Termination for convenience', type: 'tag',
    q: 'Can either party end the agreement without cause, and on what notice?',
    opts: { 'Customer only': 'amber', 'Either party': 'amber', 'Not allowed': 'green' }, pool: [
      ['Not allowed', 'Termination', 'Either party may terminate this Agreement only for material breach not remedied within thirty (30) days of notice.'],
      ['Customer only', 'Termination', 'Customer may terminate this Agreement for convenience on ninety (90) days’ written notice.'],
      ['Either party', 'Termination', 'Either party may terminate this Agreement for any reason on six (6) months’ written notice.']] },
  { key: 'notice', re: /notice period|notice to (?:end|terminate|stop)|how much notice/i, label: 'Notice to end', type: 'text',
    q: 'How much notice is needed to end it or stop a renewal?', pool: [
      ['90 days before renewal', 'Term and renewal', 'Either party may prevent renewal by giving at least ninety (90) days’ notice before the end of the then-current term.'],
      ['60 days', 'Term and renewal', 'This Agreement may be terminated by either party on sixty (60) days’ written notice.'],
      ['6 months', 'Term and renewal', 'Either party may terminate on not less than six (6) months’ written notice.']] },
  { key: 'renew', re: /auto(?:matic)?[- ]?renew|renewal|renews/i, label: 'Renewal', type: 'tag',
    q: 'Does the agreement renew automatically?', opts: { 'Renews automatically': 'amber', 'Ends unless renewed': 'green', 'Not stated': 'grey' }, pool: [
      ['Renews automatically', 'Term', 'This Agreement shall renew automatically for successive periods of twelve (12) months unless either party gives notice.'],
      ['Ends unless renewed', 'Term', 'This Agreement shall expire at the end of the Initial Term unless the parties agree in writing to renew it.'],
      ['Renews automatically', 'Term', 'The Subscription Term renews for further twelve (12) month periods unless cancelled in accordance with clause 2.3.']] },
  { key: 'cap', re: /liability|cap\b|limitation/i, label: 'Liability cap', type: 'text',
    q: 'What is the cap on liability?', pool: [
      ['12 months of fees', 'Limitation of liability', 'Each party’s total liability shall not exceed the fees paid or payable in the twelve (12) months before the claim.'],
      ['2× annual fees', 'Limitation of liability', 'Liability is limited to two times (2x) the annual Fees payable under the then-current Order Form.'],
      ['£1,000,000', 'Limitation of liability', 'The aggregate liability of each party shall not exceed one million pounds (£1,000,000).']] },
  { key: 'pay', re: /payment|invoice|net \d+|fees? (?:are )?payable/i, label: 'Payment terms', type: 'text',
    q: 'When are invoices due?', pool: [
      ['30 days', 'Fees and payment', 'Invoices are payable within thirty (30) days of the invoice date.'],
      ['45 days', 'Fees and payment', 'The Customer shall pay each undisputed invoice within forty-five (45) days of receipt.'],
      ['Annually in advance', 'Fees and payment', 'Fees are invoiced annually in advance and are payable within thirty (30) days.']] },
  { key: 'data', re: /transfer|data residency|where (?:is )?data|personal data|gdpr/i, label: 'Data transfers', type: 'text',
    q: 'Can personal data leave the UK and EU, and on what basis?', pool: [
      ['Standard Contractual Clauses', 'Data protection', 'Transfers outside the EEA shall be made only under the Standard Contractual Clauses.'],
      ['UK and EU only', 'Data protection', 'Supplier shall not process Customer Personal Data outside the United Kingdom and the European Economic Area.'],
      ['Not addressed', 'Whole document', 'No clause in this document addresses where personal data may be processed.']] },
  { key: 'ai', re: /\bai\b|artificial intelligence|machine learning|train(?:ing)? (?:on|models)/i, label: 'AI and model training', type: 'tag',
    q: 'Does it limit the use of the customer’s data to train AI models?', opts: { Prohibited: 'amber', 'Allowed with consent': 'blue', 'Not addressed': 'grey' }, pool: [
      ['Not addressed', 'Whole document', 'No clause in this document refers to artificial intelligence or to training models on customer data.'],
      ['Prohibited', 'Use of data', 'Supplier shall not use Customer Data to train or improve any machine learning model.'],
      ['Allowed with consent', 'Use of data', 'Supplier may use aggregated Customer Data to improve its models only with Customer’s prior written consent.']] },
  { key: 'nonsol', re: /non-?solicit|poach|hire (?:our|their) staff/i, label: 'Non-solicit', type: 'yesno',
    q: 'Does it stop either party hiring the other’s staff?', pool: [
      ['No', 'Whole document', 'No clause restricts either party from employing or engaging the other’s staff.'],
      ['Yes, 12 months', 'Non-solicitation', 'Neither party shall solicit any employee of the other for twelve (12) months after the end of this Agreement.']] },
  { key: 'insurance', re: /insurance|insured/i, label: 'Insurance', type: 'text',
    q: 'What insurance must the supplier hold?', pool: [
      ['£5m professional indemnity', 'Insurance', 'Supplier shall maintain professional indemnity insurance of not less than £5,000,000 for each claim.'],
      ['Not stated', 'Whole document', 'No clause in this document requires either party to hold insurance.']] },
  { key: 'audit', re: /audit/i, label: 'Audit rights', type: 'text',
    q: 'What audit rights does the other party have?', pool: [
      ['Remote, once a year', 'Audit', 'Customer may audit Supplier’s compliance once in any twelve-month period by reviewing Supplier’s reports.'],
      ['On site, on 30 days’ notice', 'Audit', 'Customer may carry out an on-site audit on not less than thirty (30) days’ notice, during business hours.'],
      ['None', 'Whole document', 'The agreement gives no right of audit.']] },
];

/* Documents a template has no answer for get one of these. */
const RT_GENERIC_POOL = [
  ['Not stated', 'Whole document', 'No clause in this document addresses this question.'],
];

const RT_SEED = (() => {
  const R = 'Roger Bennett', G = 'Grace Coleman', M = 'Matt Rivera';
  const at = (d, t = '10:00') => `2026-${d}T${t}:00`;
  const W = 'Whole document';
  const col = (tplId, key, extra) => ({ id: key, ...structuredClone(RT_TEMPLATES.find(t => t.id === tplId).cols.find(c => c.key === key)), ...extra });
  /* a document and its answers, one per column in the table's order */
  const doc = (id, name, kind, pages, answers) => ({ id, name, kind, pages, answers });
  const mk = (t) => {
    const cells = {};
    for (const d of t.docs) { cells[d.id] = {}; t.cols.forEach((c, i) => { if (d.answers[i]) cells[d.id][c.id] = d.answers[i]; }); delete d.answers; }
    for (const d of t.pending || []) { d.cells = {}; t.cols.forEach((c, i) => { if (d.answers[i]) d.cells[c.id] = d.answers[i]; }); delete d.answers; }
    return { marks: {}, published: null, pending: [], ...t, cells };
  };
  const mark = (state, by, when, extra) => ({ state, by, when: at(when[0], when[1]), ...extra });

  /* ── the hero: Northwind's material contracts, read for the acquisition ── */
  const nw = mk({
    id: 'northwind', name: 'Northwind acquisition: material contracts', status: 'live', owner: R, updated: at('11-18', '16:40'),
    template: 'tpl-mna', vault: 'northwind-dataroom', synced: at('11-18', '16:40'),
    description: 'What happens to each of Northwind’s material contracts when we buy the company.',
    cols: ['cp', 'type', 'coc', 'asg', 'exp', 'cap', 'law', 'exc'].map(k => col('tpl-mna', k)),
    docs: [
      doc('nw1', 'Customer MSA – Harbor Retail.pdf', 'Agreement', 34, [
        ['Harbor Retail plc', '1.1 · p. 1', 'This Master Services Agreement is made between Northwind Software Ltd (“Supplier”) and Harbor Retail plc (“Customer”).'],
        ['Customer', '1.1 · p. 1', 'Supplier shall provide the Platform and the Services to Customer on the terms of this Agreement.'],
        ['Terminate right', '18.2 · p. 27', 'If Supplier undergoes a Change of Control, Customer may terminate this Agreement by written notice given within sixty (60) days of becoming aware of it.'],
        ['Consent required', '21.1 · p. 30', 'Neither party may assign, novate or otherwise transfer this Agreement without the prior written consent of the other party.'],
        ['31 Mar 2028', 'Order Form · p. 33', 'Initial Term: thirty-six (36) months from 1 April 2025. The Agreement ends at the end of the Initial Term unless renewed in writing.'],
        ['12 months of fees', '14.1 · p. 21', 'Each party’s total liability shall not exceed the Fees paid or payable in the twelve (12) months preceding the event giving rise to the claim.'],
        ['England and Wales', '24.1 · p. 32', 'This Agreement and any dispute arising out of it are governed by the laws of England and Wales.'],
        ['No', W, 'Searched all 34 pages. No clause gives Harbor exclusivity or restricts who Northwind may sell to.']]),
      doc('nw2', 'Customer MSA – Trellis Health.pdf', 'Agreement', 29, [
        ['Trellis Health Ltd', '1.1 · p. 1', 'This Agreement is made between Northwind Software Ltd and Trellis Health Ltd.'],
        ['Customer', '1.1 · p. 1', 'Northwind shall provide the subscription services described in each Order Form.'],
        ['None', W, 'No clause refers to a change of control. A share sale does not transfer the Agreement, so clause 19.3 on assignment is not engaged.'],
        ['Consent required', '19.3 · p. 24', 'Neither party may assign this Agreement without the other’s written consent, such consent not to be unreasonably withheld or delayed.'],
        ['30 Jun 2027, renews yearly', '2.1 · p. 3', 'This Agreement continues until 30 June 2027 and then renews for successive twelve-month periods unless either party gives ninety (90) days’ notice.'],
        ['£2m aggregate', '13.2 · p. 18', 'The aggregate liability of each party under this Agreement shall not exceed two million pounds (£2,000,000).'],
        ['England and Wales', '22 · p. 27', 'This Agreement is governed by the laws of England and Wales.'],
        ['No', W, 'Searched all 29 pages. No exclusivity or non-compete provision.']]),
      doc('nw3', 'Customer MSA – Sentinel Health.pdf', 'Agreement', 41, [
        ['Sentinel Health Inc.', '1.1 · p. 1', 'This Master Subscription Agreement is entered into by Northwind Software Ltd and Sentinel Health Inc.'],
        ['Customer', '1.1 · p. 1', 'Supplier grants Customer a subscription to the Platform for the Term.'],
        ['Consent required', '16.4 · p. 19', 'Supplier shall not undergo a Change of Control without Customer’s prior written consent. Failure to obtain consent is a material breach.'],
        ['Consent required', '16.1 · p. 19', 'Neither party may assign this Agreement, in whole or in part, without the prior written consent of the other party.'],
        ['31 Jan 2029', '3.1 · p. 4', 'The Term begins on the Effective Date and ends on 31 January 2029.'],
        ['2× annual fees', '12.1 · p. 15', 'Supplier’s liability is limited to two times (2x) the annual Fees payable under the then-current Order Form.'],
        ['New York', '20.1 · p. 36', 'This Agreement shall be governed by the laws of the State of New York.'],
        ['Yes, named competitors', 'Schedule 3 · p. 38', 'During the Term, Supplier shall not license the Platform to any Restricted Competitor listed in Annex A.']]),
      doc('nw4', 'Customer MSA – Vantage GmbH.pdf', 'Agreement', 26, [
        ['Vantage GmbH', '1 · p. 1', 'Agreement between Northwind Software Ltd and Vantage GmbH, Munich.'],
        ['Customer', '1 · p. 1', 'Northwind provides the Platform to Vantage as a hosted service.'],
        ['Notice only', '15.3 · p. 18', 'Supplier shall notify Customer in writing within thirty (30) days after any Change of Control.'],
        ['Free to affiliates', '15.1 · p. 18', 'Either party may assign this Agreement to an Affiliate on written notice. Any other assignment requires consent.'],
        ['14 Feb 2027', '2 · p. 2', 'The Agreement runs for three years from 15 February 2024.'],
        ['12 months of fees', '11.2 · p. 13', 'Liability is limited to the fees paid in the twelve (12) months before the claim.'],
        ['Germany', '19 · p. 24', 'This Agreement is governed by German law. The courts of Munich have exclusive jurisdiction.'],
        ['No', W, 'Searched all 26 pages. No exclusivity provision.']]),
      doc('nw5', 'Order Form – Ostrava Bank.pdf', 'Order form', 12, [
        ['Ostrava Bank a.s.', 'Cover · p. 1', 'Order Form between Northwind Software Ltd (“Provider”) and Ostrava Bank a.s. (“Bank”).'],
        ['Customer', 'Cover · p. 1', 'The Bank subscribes to the Platform on the terms of this Order Form and the Provider’s Master Terms.'],
        ['Terminate right', 'Sch. 2, 4.1 · p. 9', 'The Bank may terminate where the Provider undergoes a change of control, in line with its obligations under DORA on ICT third-party providers.'],
        ['Consent required', 'Sch. 2, 6 · p. 10', 'The Provider may not assign or subcontract any critical function without the Bank’s prior written consent.'],
        ['9 Jan 2029', 'Cover · p. 1', 'Subscription Term: 36 months from 10 January 2026.'],
        ['24 months of fees', 'Sch. 2, 8 · p. 11', 'The Provider’s liability is capped at the fees paid in the twenty-four (24) months preceding the claim.'],
        ['England and Wales', 'Master Terms 17', 'The Master Terms are governed by the laws of England and Wales.'],
        ['No', W, 'Searched all 12 pages. No exclusivity provision.']]),
      doc('nw6', 'Reseller Agreement – Brightwell.pdf', 'Agreement', 22, [
        ['Brightwell AB', '1 · p. 1', 'Reseller Agreement between Northwind Software Ltd and Brightwell AB, Stockholm.'],
        ['Partner', '2.1 · p. 3', 'Supplier appoints Reseller to market and resell the Platform in the Territory.'],
        ['Terminate right', '12.2 · p. 15', 'Either party may terminate on ninety (90) days’ notice following a Change of Control of the other party.'],
        ['Consent required', '17 · p. 19', 'Neither party may assign this Agreement without the other’s prior written consent.'],
        ['30 Sep 2027', '11.1 · p. 14', 'This Agreement continues until 30 September 2027.'],
        ['6 months of fees', '10.1 · p. 12', 'Each party’s liability is limited to the amounts paid in the six (6) months before the claim.'],
        ['Sweden', '19 · p. 21', 'This Agreement is governed by Swedish law.'],
        ['Yes, Nordics exclusive', '3.1 · p. 4', 'Supplier appoints Reseller as its exclusive reseller of the Platform in Sweden, Norway and Denmark, and shall not sell directly in the Territory.']]),
      doc('nw7', 'Software Licence – Corvid Maps.pdf', 'Agreement', 18, [
        ['Corvid Maps Inc.', 'Preamble · p. 1', 'This Licence is granted by Corvid Maps Inc. (“Licensor”) to Northwind Software Ltd (“Licensee”).'],
        ['Licence', '2.1 · p. 2', 'Licensor grants Licensee a licence to embed the Corvid Maps SDK in the Licensee Product.'],
        ['Consent required', '11.1 · p. 12', 'This Licence may not be transferred, whether by assignment, operation of law or change of control, without Licensor’s prior written consent.'],
        ['Consent required', '11.1 · p. 12', 'Licensee may not assign or sublicense this Licence without Licensor’s prior written consent.'],
        ['31 Dec 2026, renews yearly', '9.1 · p. 10', 'The Licence renews for successive one-year terms unless Licensee gives thirty (30) days’ notice before renewal.'],
        ['Fees paid in 12 months', '8.2 · p. 9', 'Licensor’s liability shall not exceed the licence fees paid by Licensee in the preceding twelve (12) months.'],
        ['Delaware', '14.3 · p. 16', 'This Licence is governed by the laws of the State of Delaware.'],
        ['No', W, 'Searched all 18 pages. No exclusivity provision.']]),
      doc('nw8', 'Hosting Agreement – Brightline.pdf', 'Agreement', 27, [
        ['Brightline Hosting Ltd', '1 · p. 1', 'Master Hosting Agreement between Brightline Hosting Ltd and Northwind Software Ltd.'],
        ['Supplier', '2 · p. 2', 'Brightline shall provide the hosting services described in each Order.'],
        ['None', W, 'No clause refers to a change of control of either party.'],
        ['Free to affiliates', '18.2 · p. 24', 'Customer may assign this Agreement to any member of its group on written notice.'],
        ['14 Jan 2027, renews yearly', '3.2 · p. 3', 'This Agreement renews automatically for twelve (12) months unless Customer gives ninety (90) days’ notice.'],
        ['12 months of fees', '12.1 · p. 15', 'Brightline’s total liability shall not exceed the fees paid in the twelve (12) months preceding the claim.'],
        ['England and Wales', '21 · p. 26', 'This Agreement is governed by the laws of England and Wales.'],
        ['No', W, 'Searched all 27 pages. No exclusivity provision.']]),
      doc('nw9', 'Office Lease – Leeds.pdf', 'Lease', 46, [
        ['Calder Estates Ltd', 'Particulars · p. 2', 'Landlord: Calder Estates Ltd. Tenant: Northwind Software Ltd.'],
        ['Lease', 'Particulars · p. 2', 'The Landlord lets the Premises to the Tenant for the Term.'],
        ['None', W, 'No change-of-control clause. A sale of the Tenant’s shares is not an assignment under clause 8.'],
        ['Consent required', '8.2 · p. 17', 'The Tenant must not assign the whole of this Lease without the consent of the Landlord, such consent not to be unreasonably withheld.'],
        ['24 Jun 2034, break 2029', 'Particulars · p. 3', 'Term: ten years from 25 June 2024. Tenant break date: 24 June 2029, on six months’ notice.'],
        ['Not capped', W, 'The Lease does not cap either party’s liability.'],
        ['England and Wales', '14 · p. 44', 'This Lease is governed by the law of England and Wales.'],
        ['No', W, 'Searched all 46 pages. No restriction on Northwind’s business.']]),
      doc('nw10', 'Partnership Agreement – Calder Analytics.pdf', 'Agreement', 14, [
        ['Calder Analytics Ltd', '1 · p. 1', 'Partnership Agreement between Northwind Software Ltd and Calder Analytics Ltd, Edinburgh.'],
        ['Partner', '2 · p. 2', 'The parties will jointly market the Northwind Platform with Calder’s analytics services.'],
        ['Notice only', '10.4 · p. 10', 'A party undergoing a Change of Control shall notify the other within fourteen (14) days.'],
        ['Consent required', '13 · p. 12', 'Neither party may assign this Agreement without consent.'],
        ['31 Mar 2027', '9.1 · p. 9', 'This Agreement ends on 31 March 2027 unless extended in writing.'],
        ['£250,000', '8 · p. 8', 'Each party’s aggregate liability shall not exceed two hundred and fifty thousand pounds (£250,000).'],
        ['Scotland', '15 · p. 13', 'This Agreement is governed by the law of Scotland.'],
        ['No', W, 'Searched all 14 pages. No exclusivity provision.']]),
    ],
    /* arrived in the data room since the last sync */
    pending: [
      { ...doc('nw11', 'Amendment 2 – Harbor Retail MSA.pdf', 'Addendum', 4, [
        ['Harbor Retail plc', 'Recitals · p. 1', 'This Amendment No. 2 is made between Northwind Software Ltd and Harbor Retail plc.'],
        ['Amendment', 'Recitals · p. 1', 'The parties amend the Master Services Agreement dated 1 April 2025 as set out below.'],
        ['Notice only', '3 · p. 2', 'Clause 18.2 is deleted. Supplier shall notify Customer in writing within thirty (30) days after a Change of Control.'],
        ['Consent required', '1 · p. 1', 'Except as amended here, the Agreement continues in full force, including clause 21.1.'],
        ['31 Mar 2029', '2 · p. 1', 'The Initial Term is extended to 31 March 2029.'],
        ['12 months of fees', '1 · p. 1', 'Clause 14.1 is unchanged.'],
        ['England and Wales', '5 · p. 3', 'This Amendment is governed by the laws of England and Wales.'],
        ['No', W, 'Searched all 4 pages. No exclusivity provision.']]),
        /* an amendment changes the answers its agreement already has */
        amends: { doc: 'nw1', cols: { coc: ['Notice only', 'Amendment 2, cl. 3 · p. 2'], exp: ['31 Mar 2029', 'Amendment 2, cl. 2 · p. 1'] } },
        added: at('11-19', '09:12'), by: G },
      { ...doc('nw12', 'Customer MSA – Northgate Foods.pdf', 'Agreement', 31, [
        ['Northgate Foods Ltd', '1.1 · p. 1', 'This Agreement is made between Northwind Software Ltd and Northgate Foods Ltd.'],
        ['Customer', '1.1 · p. 1', 'Supplier shall provide the Platform to Customer for the Term.'],
        ['Consent required', '17.3 · p. 22', 'Supplier shall obtain Customer’s prior written consent before any Change of Control, such consent not to be unreasonably withheld.'],
        ['Consent required', '17.1 · p. 22', 'Neither party may assign this Agreement without the other’s consent.'],
        ['30 Nov 2027', '2.1 · p. 3', 'The Term is two years from 1 December 2025.'],
        ['12 months of fees', '13 · p. 17', 'Liability is capped at the Fees paid in the twelve (12) months preceding the claim.'],
        ['England and Wales', '23 · p. 30', 'This Agreement is governed by the laws of England and Wales.'],
        ['No', W, 'Searched all 31 pages. No exclusivity provision.']]),
        added: at('11-19', '09:14'), by: G },
      { ...doc('nw13', 'Payroll Services Agreement – Pennant.pdf', 'Agreement', 16, [
        ['Pennant Payroll Ltd', '1 · p. 1', 'Agreement between Pennant Payroll Ltd and Northwind Software Ltd for payroll services.'],
        ['Supplier', '2 · p. 2', 'Pennant shall run Northwind’s monthly UK payroll.'],
        ['None', W, 'No clause refers to a change of control.'],
        ['Free to affiliates', '14 · p. 13', 'Customer may assign this Agreement to a member of its group on notice.'],
        ['31 Aug 2027', '3 · p. 3', 'This Agreement runs until 31 August 2027.'],
        ['£500,000', '10 · p. 10', 'Pennant’s liability is capped at five hundred thousand pounds (£500,000).'],
        ['England and Wales', '17 · p. 15', 'This Agreement is governed by the laws of England and Wales.'],
        ['No', W, 'Searched all 16 pages. No exclusivity provision.']]),
        added: at('11-19', '09:15'), by: M },
    ],
  });
  /* what the team has already checked */
  const ok = (when) => mark('verified', G, when);
  Object.assign(nw.marks, {
    'nw1|coc': ok(['11-14', '11:20']), 'nw1|asg': ok(['11-14', '11:21']), 'nw1|exp': ok(['11-14', '11:22']),
    'nw3|coc': ok(['11-14', '11:40']), 'nw5|coc': ok(['11-14', '12:05']), 'nw6|coc': ok(['11-17', '10:10']),
    'nw6|exc': mark('verified', G, ['11-17', '10:12'], { comments: [
      { by: G, when: at('11-17', '10:14'), text: 'Brightwell is our exclusive reseller in the Nordics until 2027, so after closing our own Nordic deals would have to go through them. Roger, should corp dev see this before signing?' },
      { by: R, when: at('11-17', '11:02'), text: 'Yes. Adding it to the issues list for Thursday.' }] }),
    'nw7|coc': ok(['11-17', '10:30']),
    'nw3|exc': mark('flagged', G, ['11-17', '10:40'], { note: 'Annex A names six competitors. Two of them are our customers today.' }),
    'nw7|exp': mark('flagged', M, ['11-18', '09:05'], { note: 'Renews 31 Dec. Notice to stop is due by 1 Dec if we want to renegotiate first.' }),
    'nw4|coc': { comments: [{ by: M, when: at('11-18', '09:30'), text: 'Notice is due after closing, so this does not hold up signing.' }] },
  });

  /* ── the DPAs, checked against the playbook ── */
  const dpa = mk({
    id: 'customer-dpas', name: 'Customer DPAs: breach notice and audits', status: 'draft', owner: R, updated: at('11-12', '15:05'),
    template: 'tpl-dpa', vault: 'customer-dpas', synced: at('11-12', '15:05'),
    description: 'Every signed customer DPA against our DPA playbook, ahead of the sub-processor change in January.',
    cols: ['cp', 'breach', 'audit', 'subp', 'pb'].map(k => col('tpl-dpa', k)),
    docs: [
      doc('dp1', 'Harbor Retail – DPA (customer redline).docx', 'Addendum', 15, [
        ['Harbor Retail plc', 'Parties · p. 1', 'This Data Processing Addendum is between Harbor Retail plc (Controller) and us (Processor).'],
        ['48 hours', '9.1 · p. 7', 'Processor shall notify Controller of a Personal Data Breach within forty-eight (48) hours of becoming aware of it.'],
        ['On site, on demand', '11.2 · p. 9', 'Controller may audit Processor’s premises and systems at any time on reasonable notice.'],
        ['30 days’ notice, may object', '7.3 · p. 6', 'Processor shall give thirty (30) days’ notice of a new Sub-processor. Controller may object on reasonable grounds.'],
        ['Outside', 'DPA playbook · Breach notice', 'Our playbook allows 72 hours at the shortest. 48 hours and on-demand on-site audits are both outside it.']]),
      doc('dp2', 'Trellis – DPA (signed).pdf', 'Addendum', 11, [
        ['Trellis Health Ltd', 'Parties · p. 1', 'This Data Processing Addendum forms part of the Agreement between Trellis Health Ltd and us.'],
        ['Without undue delay', '8.1 · p. 6', 'Processor shall notify Controller without undue delay after becoming aware of a Personal Data Breach.'],
        ['Remote, once a year', '10.1 · p. 8', 'Controller may audit compliance once a year by reviewing Processor’s SOC 2 report and questionnaire answers.'],
        ['Published list, 30 days', '6.2 · p. 5', 'Processor will update its published Sub-processor list at least thirty (30) days before a new Sub-processor starts.'],
        ['Meets', 'DPA playbook', 'Both terms are our standard position.']]),
      doc('dp3', 'Sentinel Health – DPA (signed).pdf', 'Addendum', 13, [
        ['Sentinel Health Inc.', 'Parties · p. 1', 'This DPA is entered into by Sentinel Health Inc. and us.'],
        ['72 hours', '8.1 · p. 7', 'Processor shall notify Controller of a Personal Data Breach within seventy-two (72) hours.'],
        ['Remote yearly; on site after a breach', '10.2 · p. 9', 'Controller may conduct an on-site audit following a Personal Data Breach affecting Controller Data.'],
        ['30 days’ notice, may object', '6.3 · p. 5', 'Controller may object to a new Sub-processor within fourteen (14) days of notice.'],
        ['Within fallback', 'DPA playbook · Audits', '72 hours is our fallback for breach notice. An on-site audit after a breach is the agreed fallback for audits.']]),
      doc('dp4', 'Brightpath – DPA (signed).pdf', 'Addendum', 11, [
        ['Brightpath Ltd', 'Parties · p. 1', 'This DPA is between Brightpath Ltd and us.'],
        ['Without undue delay', '8.1 · p. 6', 'Processor shall notify Controller without undue delay after becoming aware of a Personal Data Breach.'],
        ['Remote, once a year', '10.1 · p. 8', 'Controller may audit compliance once a year by reviewing Processor’s reports.'],
        ['Published list, 30 days', '6.2 · p. 5', 'Processor will update its published Sub-processor list at least thirty (30) days in advance.'],
        ['Meets', 'DPA playbook', 'Both terms are our standard position.']]),
    ],
  });
  dpa.marks['dp1|pb'] = mark('flagged', R, ['11-12', '15:00'], { note: 'Harbor’s redline is still open. Do not sign until the audit term moves.' });

  /* ── supplier renewals ── */
  const sup = mk({
    id: 'supplier-renewals', name: 'Supplier renewals: next two quarters', status: 'live', owner: M, updated: at('11-06', '10:30'),
    template: 'tpl-supplier', vault: 'suppliers-2026', synced: at('11-06', '10:30'),
    description: 'Which supplier contracts renew before June, and the date notice is due on each.',
    cols: ['cp', 'renew', 'notice', 'price', 'cap'].map(k => col('tpl-supplier', k)),
    docs: [
      doc('sp1', 'Brightline Hosting – Master Agreement.pdf', 'Agreement', 31, [
        ['Brightline Hosting Ltd', '1 · p. 1', 'Master Agreement between Brightline Hosting Ltd and us.'],
        ['14 Jan 2027, 12 months', '3.2 · p. 3', 'This Agreement renews automatically for twelve (12) months unless Customer gives ninety (90) days’ notice.'],
        ['16 Oct 2026 (passed)', '3.2 · p. 3', 'Notice must be given at least ninety (90) days before 14 January 2027.'],
        ['Yes, on 60 days’ notice', '7.4 · p. 8', 'Brightline may change its prices on sixty (60) days’ notice, effective from the next renewal.'],
        ['12 months of fees', '12.1 · p. 15', 'Liability shall not exceed the fees paid in the twelve (12) months preceding the claim.']]),
      doc('sp2', 'Ironclad Logistics – Supplier Agreement (signed).pdf', 'Agreement', 18, [
        ['Ironclad Logistics Ltd', '1 · p. 1', 'Supplier Agreement on our standard terms with Ironclad Logistics Ltd.'],
        ['Ends 30 Sep 2028', '2.1 · p. 2', 'The Term is twenty-four (24) months from 1 October 2026. There is no automatic renewal.'],
        ['Not needed', '2.1 · p. 2', 'The Agreement ends at the end of the Term unless both parties agree to extend it.'],
        ['No', '6.1 · p. 6', 'The Charges are fixed for the Term.'],
        ['£2m', '11.2 · p. 12', 'The Supplier’s aggregate liability shall not exceed two million pounds (£2,000,000).']]),
      doc('sp3', 'Halden Packaging – Amendment 2.pdf', 'Addendum', 2, [
        ['Halden Packaging Ltd', 'Recitals · p. 1', 'Amendment No. 2 to the Supply Agreement with Halden Packaging Ltd.'],
        ['Ends 30 Jun 2027', '1 · p. 1', 'The Term is extended to 30 June 2027.'],
        ['31 Mar 2027', 'Supply Agreement 2.3', 'Either party may decline a further extension by three months’ notice before expiry.'],
        ['Fixed to Jun 2027', '2 · p. 1', 'Prices are fixed for the extended Term.'],
        ['As in the Supply Agreement', '1 · p. 1', 'All other terms of the Supply Agreement continue unchanged.']]),
      doc('sp4', 'Kestrel Freight – Supplier Agreement.docx', 'Agreement', 16, [
        ['Kestrel Freight Ltd', '1 · p. 1', 'Supplier Agreement between Kestrel Freight Ltd and us (draft).'],
        ['Not yet signed', 'Cover · p. 1', 'Draft for negotiation. Term to be agreed.'],
        ['—', 'Cover · p. 1', 'No term agreed yet.'],
        ['Yes, by notice', '7.2 · p. 7', 'Kestrel may vary the Charges on thirty (30) days’ notice to reflect fuel and labour costs.'],
        ['6 months of fees (their ask)', '10.1 · p. 11', 'Supplier’s liability is limited to the Charges paid in the six (6) months before the claim.']]),
    ],
  });
  sup.published = 0;
  sup.marks['sp1|notice'] = mark('flagged', M, ['11-06', '10:25'], { note: 'Missed. Brightline renews in January at the new price unless we negotiate.' });

  /* ── signed NDAs ── */
  const nda = mk({
    id: 'ndas-fy26', name: 'Signed NDAs: FY26', status: 'live', owner: G, updated: at('10-28', '14:00'),
    template: 'tpl-nda', vault: null, synced: at('10-28', '14:00'),
    description: 'Every NDA signed this financial year, for the non-solicit question from People.',
    cols: ['cp', 'mutual', 'period', 'nonsol', 'law'].map(k => col('tpl-nda', k)),
    docs: [
      doc('nd1', 'Mutual NDA – Northwind Ltd (signed).pdf', 'Agreement', 5, [
        ['Northwind Software Ltd', 'Parties · p. 1', 'This Mutual NDA is made between us and Northwind Software Ltd.'],
        ['Yes', '1 · p. 1', 'Each party may disclose Confidential Information to the other.'],
        ['3 years', '6 · p. 3', 'The obligations in this Agreement last for three (3) years from the Effective Date.'],
        ['Yes, 12 months', '8 · p. 4', 'Neither party shall solicit any employee of the other involved in the Purpose for twelve (12) months.'],
        ['England and Wales', '10 · p. 5', 'This Agreement is governed by the laws of England and Wales.']]),
      doc('nd2', 'NDA – Birch Labs (their paper).pdf', 'Agreement', 4, [
        ['Birch Labs Inc.', 'Parties · p. 1', 'Non-Disclosure Agreement between Birch Labs Inc. and us.'],
        ['No, one-way', '1 · p. 1', 'Recipient shall keep confidential the information disclosed by Birch Labs.'],
        ['5 years', '5 · p. 2', 'Recipient’s obligations survive for five (5) years.'],
        ['Yes, 24 months', '7 · p. 3', 'Recipient shall not hire any Birch Labs employee for twenty-four (24) months.'],
        ['California', '9 · p. 4', 'This Agreement is governed by the laws of California.']]),
      doc('nd3', 'Mutual NDA – Trellis Health (signed).pdf', 'Agreement', 5, [
        ['Trellis Health Ltd', 'Parties · p. 1', 'Mutual NDA between Trellis Health Ltd and us.'],
        ['Yes', '1 · p. 1', 'Both parties may disclose.'],
        ['3 years', '6 · p. 3', 'Obligations last three (3) years.'],
        ['No', W, 'No clause restricts hiring.'],
        ['England and Wales', '10 · p. 5', 'Governed by the laws of England and Wales.']]),
      doc('nd4', 'Mutual NDA – Sentinel Health (signed).pdf', 'Agreement', 6, [
        ['Sentinel Health Inc.', 'Parties · p. 1', 'Mutual NDA between Sentinel Health Inc. and us.'],
        ['Yes', '1 · p. 1', 'Both parties may disclose.'],
        ['2 years', '6 · p. 3', 'Obligations last two (2) years from disclosure.'],
        ['No', W, 'No clause restricts hiring.'],
        ['New York', '11 · p. 6', 'Governed by the laws of the State of New York.']]),
      doc('nd5', 'Mutual NDA – Calder Analytics (signed).pdf', 'Agreement', 5, [
        ['Calder Analytics Ltd', 'Parties · p. 1', 'Mutual NDA between Calder Analytics Ltd and us.'],
        ['Yes', '1 · p. 1', 'Both parties may disclose.'],
        ['3 years', '6 · p. 3', 'Obligations last three (3) years.'],
        ['Yes, 12 months', '8 · p. 4', 'Neither party shall solicit the other’s employees for twelve (12) months.'],
        ['Scotland', '10 · p. 5', 'Governed by the law of Scotland.']]),
    ],
  });
  nda.published = 0;

  /* ── leases ── */
  const lease = mk({
    id: 'leases', name: 'Office leases: breaks and renewals', status: 'draft', owner: M, updated: at('10-21', '12:15'),
    template: 'tpl-lease', vault: null, synced: at('10-21', '12:15'),
    description: 'The four offices, and the dates a decision is due on each.',
    cols: ['cp', 'exp', 'brk', 'rent', 'review'].map(k => col('tpl-lease', k)),
    docs: [
      doc('ls1', 'Lease – London, 40 Leman Street.pdf', 'Lease', 58, [
        ['Aldgate Property Ltd', 'Particulars · p. 2', 'Landlord: Aldgate Property Ltd.'],
        ['28 Sep 2031', 'Particulars · p. 3', 'Term: ten years from 29 September 2021.'],
        ['29 Sep 2026, passed', '9 · p. 21', 'Tenant may end this Lease on 29 September 2026 by six months’ notice.'],
        ['£684,000', 'Particulars · p. 3', 'Rent: £684,000 a year, exclusive of VAT.'],
        ['29 Sep 2026', 'Sch. 4 · p. 49', 'Rent reviews on the fifth anniversary of the Term start.']]),
      doc('ls2', 'Lease – Manchester, Spinningfields.pdf', 'Lease', 49, [
        ['Irwell Estates Ltd', 'Particulars · p. 2', 'Landlord: Irwell Estates Ltd.'],
        ['31 Mar 2029', 'Particulars · p. 3', 'Term: seven years from 1 April 2022.'],
        ['None', W, 'No break option.'],
        ['£198,500', 'Particulars · p. 3', 'Rent: £198,500 a year.'],
        ['1 Apr 2027', 'Sch. 3 · p. 41', 'Upward-only review on 1 April 2027.']]),
      doc('ls3', 'Lease – Dublin, Grand Canal.pdf', 'Lease', 44, [
        ['Canal Quarter DAC', 'Particulars · p. 2', 'Landlord: Canal Quarter DAC.'],
        ['30 Jun 2030', 'Particulars · p. 3', 'Term: eight years from 1 July 2022.'],
        ['1 Jul 2027, 9 months’ notice', '10 · p. 22', 'Tenant may break on 1 July 2027 on nine months’ notice: by 1 October 2026.'],
        ['€312,000', 'Particulars · p. 3', 'Rent: €312,000 a year.'],
        ['1 Jul 2027', 'Sch. 2 · p. 37', 'Rent review on the fifth anniversary.']]),
      doc('ls4', 'Office Lease – Leeds.pdf', 'Lease', 46, [
        ['Calder Estates Ltd', 'Particulars · p. 2', 'Landlord: Calder Estates Ltd.'],
        ['24 Jun 2034', 'Particulars · p. 3', 'Term: ten years from 25 June 2024.'],
        ['24 Jun 2029, 6 months’ notice', 'Particulars · p. 3', 'Tenant break date: 24 June 2029, on six months’ notice.'],
        ['£212,000', 'Particulars · p. 3', 'Rent: £212,000 a year.'],
        ['25 Jun 2029', 'Sch. 4 · p. 40', 'Rent review on the fifth anniversary.']]),
    ],
  });

  /* ── the Acme MSA, turn by turn ── */
  const acme = mk({
    id: 'acme-turns', name: 'Acme MSA: what each turn changed', status: 'draft', owner: G, updated: at('10-01', '17:10'),
    template: 'tpl-commercial', vault: 'acme-msa', synced: at('10-01', '17:10'),
    description: 'Our paper and Acme’s two redlines side by side, one row a turn.',
    cols: [col('tpl-commercial', 'cap'), { id: 'tfc', ...structuredClone(RT_SUBJECTS.find(s => s.key === 'tfc')), pool: undefined },
      col('tpl-commercial', 'law'), { id: 'term', key: 'term', label: 'Term', type: 'text', q: 'How long is the initial term?' }],
    docs: [
      doc('ac1', 'Master Services Agreement – our paper v1.docx', 'Agreement', 24, [
        ['12 months of fees', '12.1 · p. 14', 'Each party’s liability shall not exceed the fees paid in the twelve (12) months before the claim.'],
        ['Not allowed', '13.1 · p. 15', 'Either party may terminate only for material breach not remedied within thirty (30) days.'],
        ['Delaware', '19 · p. 22', 'This Agreement is governed by the laws of the State of Delaware.'],
        ['36 months', 'Order Form · p. 24', 'Subscription Term: 36 months.']]),
      doc('ac2', 'Acme redline – MSA v2.docx', 'Agreement', 26, [
        ['24 months of fees', '12.1 · p. 14', 'Each party’s liability shall not exceed the fees paid in the twenty-four (24) months before the claim.'],
        ['Customer only', '13.3 · p. 16', 'Customer may terminate for convenience on ninety (90) days’ notice.'],
        ['Delaware', '19 · p. 23', 'This Agreement is governed by the laws of the State of Delaware.'],
        ['36 months', 'Order Form · p. 26', 'Subscription Term: 36 months.']]),
      doc('ac3', 'Acme redline – MSA v3.docx', 'Agreement', 27, [
        ['3× annual fees', '12.1 · p. 15', 'Each party’s liability shall not exceed three times (3x) the annual fees.'],
        ['Customer only', '13.3 · p. 16', 'Customer may terminate for convenience on thirty (30) days’ notice.'],
        ['New York', '19 · p. 24', 'This Agreement is governed by the laws of the State of New York.'],
        ['36 months', 'Order Form · p. 27', 'Subscription Term: 36 months.']]),
    ],
  });
  acme.cols[1].opts = { 'Customer only': 'amber', 'Either party': 'amber', 'Not allowed': 'green' };

  return [nw, dpa, sup, nda, lease, acme];
})();
