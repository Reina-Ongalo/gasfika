/* GasFika default shop data. The admin area edits a copy kept on this device (localStorage key gf_shop). */
const DEFAULT_SHOP = {
  products: [
    {sku:'kgas-6', brand:'K-Gas', size:'6 kg', kind:'refill', price:1350, stock:24, cost:1160, low:6},
    {sku:'kgas-13', brand:'K-Gas', size:'13 kg', kind:'refill', price:3200, stock:11, cost:2790, low:4},
    {sku:'pro-6', brand:'ProGas', size:'6 kg', kind:'refill', price:1350, stock:18, cost:1170, low:6},
    {sku:'pro-13', brand:'ProGas', size:'13 kg', kind:'refill', price:3200, stock:9, cost:2800, low:4},
    {sku:'total-6', brand:'TotalEnergies', size:'6 kg', kind:'refill', price:1350, stock:21, cost:1165, low:6},
    {sku:'total-13', brand:'TotalEnergies', size:'13 kg', kind:'refill', price:3150, stock:12, cost:2760, low:4},
    {sku:'afri-6', brand:'Afrigas', size:'6 kg', kind:'refill', price:1400, stock:8, cost:1210, low:5},
    {sku:'afri-13', brand:'Afrigas', size:'13 kg', kind:'refill', price:2900, stock:3, cost:2540, low:4},
    {sku:'total-new-6', brand:'TotalEnergies', size:'6 kg', kind:'new', price:3370, stock:7, cost:2990, low:3},
    {sku:'total-new-13', brand:'TotalEnergies', size:'13 kg', kind:'new', price:6930, stock:4, cost:6250, low:2},
    {sku:'kgas-50', brand:'K-Gas', size:'50 kg', kind:'business', price:11800, stock:6, cost:10600, low:2},
    {sku:'total-50', brand:'TotalEnergies', size:'50 kg', kind:'business', price:11500, stock:5, cost:10350, low:2},
    {sku:'afri-50', brand:'Afrigas', size:'50 kg', kind:'business', price:11200, stock:4, cost:10100, low:2},
    {sku:'pro-50', brand:'ProGas', size:'50 kg', kind:'business', price:11900, stock:3, cost:10700, low:2}
  ],
  accessories: [
    {id:'hose', name:'Gas hose pipe, 1.5 m', note:'LPG hose, replace every 2 years', price:450, stock:30, icon:'hose', photo:'img/acc-hose.jpg'},
    {id:'clips', name:'Hose clips (pair)', note:'Stainless steel worm-drive clips', price:60, stock:60, icon:'clips', photo:'img/acc-clips.jpg'},
    {id:'reg13', name:'Regulator for 13 kg', note:'Low-pressure regulator with child lock', price:1350, stock:14, icon:'regulator', photo:'img/acc-reg13.jpg'},
    {id:'reg6', name:'Regulator for 6 kg', note:'Low-pressure safety regulator, boxed', price:1100, stock:12, icon:'regulator', photo:'img/acc-reg6.jpg'},
    {id:'meko', name:'Burner for 6 kg', note:'Brass valve burner that sits on the cylinder', price:750, stock:20, icon:'burner', photo:'img/acc-burner.jpg'},
    {id:'grill', name:'Pan support (grill) for 6 kg', note:'Steel ring pan support', price:450, stock:18, icon:'grill', photo:'img/acc-grill.jpg'},
    {id:'cooker2', name:'Glass-top cooker, 2 burners', note:'Tempered glass top, two brass burners. Use with a 13 kg cylinder and regulator', price:3800, stock:6, icon:'cooker', photo:'img/acc-cooker2.jpg'},
    {id:'lighter', name:'Spark gas lighter', note:'Push-trigger spark lighter, long nozzle, no fuel needed', price:250, stock:50, icon:'lighter', photo:'img/acc-lighter.jpg'}
  ],
  zones: {'Juja Town':80,'JKUAT / Gate A':80,'Gachororo':100,'Highpoint':100,'Kalimoni':120,'Juja South':120,'Juja Farm':180},
  promos: [
    {id:'p1', type:'gift', title:'Free gas lighter with every ProGas cylinder', brand:'ProGas', gift:'Gas lighter', active:true, start:'2026-12-01', end:'2027-01-31', used:41},
    {id:'p2', type:'delivery', title:'Free delivery to JKUAT on Fridays', zone:'JKUAT / Gate A', weekday:5, active:true, start:'2026-12-01', end:'2027-03-31', used:18},
    {id:'p3', type:'delivery', title:'Free delivery on 2 or more cylinders', minQty:2, active:true, start:'2026-12-01', end:'2027-02-28', used:12},
    {id:'p4', type:'code', title:'KSh 100 off with code JUJA100', code:'JUJA100', amount:100, min:1300, limit:300, active:true, start:'2026-12-01', end:'2027-01-31', used:37},
    {id:'p5', type:'code', title:'5% off a new cylinder with code NEWHOME', code:'NEWHOME', percent:5, kind:'new', limit:100, active:true, start:'2026-12-01', end:'2027-02-28', used:6}
  ],
  riders: [
    {id:'r1', name:'Peter Mwangi', phone:'0721 418 552', plate:'KMFT 482K', active:true, pin:'4821'},
    {id:'r2', name:'Brian Otieno', phone:'0798 203 117', plate:'KMGA 117C', active:true, pin:'1173'},
    {id:'r3', name:'Dennis Kiprotich', phone:'0712 660 903', plate:'KMFQ 903L', active:true, pin:'9035'}
  ],
  settings: {
    wa:'254743353554', waShow:'0743 353 554', till:'842 3971',
    swapFee:300, emergencyFee:150, emergencyMins:20, safetyFee:100,
    groupMin:3, groupDiscount:50, subDiscount:3, bizDiscount:4,
    loyaltyEvery:6, loyaltyReward:200, referral:50,
    passHash:'ac8329b674dd327977742f05ae1cd7c00961151995aebe3f6e12f34b623e7083',
    priceDate:'15 Dec 2026', tradeIn:150, tips:[0,20,50,100],
    ptsPerKg:1, earlyBonus:5, redeemPts:50, redeemKsh:100, tierMoto:30, tierJiko:100,
    siteUrl:'https://reina-ongalo.github.io/gasfika/',
    callShow:'0743 353 554', relayTopic: 'gasfika-juja-q7k2m9x4', riderFee:100, openTime:'05:00', closeTime:'22:30',
    accHash:'a0292de1806bf33e2f46c83a89040962e78ab8011d3bdc8817c158d9ef04c1db', recHash:'3e1263473ee918ca2d3ae978ba1556947402a73ed945370a87c2584f454c2863', openingCash:50000, growth:8
  },
  priceHistory: {
    'kgas-6':[['2026-09-01',1300],['2026-10-01',1350],['2026-11-01',1400],['2026-12-01',1350]],
    'pro-6':[['2026-09-01',1300],['2026-10-01',1300],['2026-11-01',1380],['2026-12-01',1350]],
    'total-6':[['2026-09-01',1320],['2026-10-01',1350],['2026-11-01',1400],['2026-12-01',1350]],
    'afri-6':[['2026-09-01',1350],['2026-10-01',1400],['2026-11-01',1450],['2026-12-01',1400]],
    'kgas-13':[['2026-09-01',3100],['2026-10-01',3200],['2026-11-01',3300],['2026-12-01',3200]],
    'pro-13':[['2026-09-01',3150],['2026-10-01',3200],['2026-11-01',3250],['2026-12-01',3200]],
    'total-13':[['2026-09-01',3100],['2026-10-01',3150],['2026-11-01',3250],['2026-12-01',3150]],
    'afri-13':[['2026-09-01',2850],['2026-10-01',2900],['2026-11-01',3000],['2026-12-01',2900]]
  }
};

const BRAND_COLOR = {'K-Gas':'#4b5a2c','ProGas':'#e8467c','TotalEnergies':'#f26a1f','Afrigas':'#24368a'};
const PHOTO_KEY = {'K-Gas':'kgas','ProGas':'pro','TotalEnergies':'total','Afrigas':'afri'};

/* Line drawings for accessories (own artwork). */
const ACC_ICON = {
  hose:'<svg viewBox="0 0 120 90"><path d="M14 70c0-30 30-30 46-30s46 0 46-26" fill="none" stroke="#2b2b2b" stroke-width="9" stroke-linecap="round"/><path d="M14 70c0-30 30-30 46-30s46 0 46-26" fill="none" stroke="#ff6a2b" stroke-width="5" stroke-linecap="round"/><rect x="6" y="66" width="16" height="14" rx="3" fill="#b8b8b8"/><rect x="98" y="6" width="16" height="14" rx="3" fill="#b8b8b8"/></svg>',
  clips:'<svg viewBox="0 0 120 90"><circle cx="40" cy="45" r="22" fill="none" stroke="#9a9a9a" stroke-width="7"/><circle cx="82" cy="45" r="22" fill="none" stroke="#b8b8b8" stroke-width="7"/><rect x="56" y="16" width="12" height="16" rx="2" fill="#7a7a7a"/><rect x="34" y="16" width="12" height="16" rx="2" fill="#7a7a7a"/></svg>',
  regulator:'<svg viewBox="0 0 120 90"><circle cx="60" cy="40" r="24" fill="#d9d9d9" stroke="#555" stroke-width="3"/><circle cx="60" cy="40" r="10" fill="#ff6a2b"/><rect x="50" y="62" width="20" height="18" rx="3" fill="#8a8a8a"/><rect x="84" y="34" width="28" height="11" rx="4" fill="#8a8a8a"/></svg>',
  burner:'<svg viewBox="0 0 120 90"><ellipse cx="60" cy="58" rx="44" ry="10" fill="#3a3a3a"/><path d="M20 56 40 34M100 56 80 34M60 66V44" stroke="#2b2b2b" stroke-width="6" stroke-linecap="round"/><ellipse cx="60" cy="50" rx="16" ry="5" fill="#777"/><path d="M50 44c2-8 6-10 4-18 6 4 8 10 6 18M64 44c2-6 6-8 4-14 5 3 6 8 4 14" fill="#2f7cf6"/></svg>',
  grill:'<svg viewBox="0 0 120 90"><circle cx="60" cy="50" r="34" fill="none" stroke="#2b2b2b" stroke-width="7"/><path d="M26 50h68M60 16v68M36 26l48 48M84 26 36 74" stroke="#2b2b2b" stroke-width="4"/></svg>',
  cooker:'<svg viewBox="0 0 120 90"><rect x="8" y="34" width="104" height="38" rx="6" fill="#cfcfcf" stroke="#555" stroke-width="2"/><ellipse cx="38" cy="40" rx="18" ry="5" fill="#333"/><ellipse cx="82" cy="40" rx="18" ry="5" fill="#333"/><circle cx="38" cy="60" r="5" fill="#555"/><circle cx="82" cy="60" r="5" fill="#555"/><path d="M32 34c2-8 6-10 4-16 6 4 7 10 5 16M76 34c2-8 6-10 4-16 6 4 7 10 5 16" fill="#2f7cf6"/></svg>',
  lighter:'<svg viewBox="0 0 120 90"><rect x="10" y="38" width="62" height="20" rx="8" fill="#ff6a2b"/><rect x="70" y="43" width="42" height="10" rx="3" fill="#9a9a9a"/><rect x="30" y="56" width="10" height="16" rx="3" fill="#2b2b2b"/></svg>',
  box:'<svg viewBox="0 0 120 90"><rect x="24" y="22" width="72" height="54" rx="6" fill="#e6dccb" stroke="#8a7a5a" stroke-width="3"/><path d="M24 36h72" stroke="#8a7a5a" stroke-width="3"/></svg>'
};

const FAQ = [
 ['How fast is delivery?','Standard orders arrive in the time window you choose. "Gas imeisha now" is a priority delivery, usually within 20 minutes in Juja.'],
 ['Which cylinders can I exchange?','Refills are brand-for-brand. If your empty is a different brand, choose the brand swap option at checkout for a small fee.'],
 ['How do I pay?','M-Pesa to our Buy Goods Till, cash on delivery, Lipa Pamoja (split the bill) or Lipa Pole Pole (save first).'],
 ['What is my delivery code?','A 4-digit code shown with every order. Give it to the rider only after you have checked the seal and the brand.'],
 ['I smell gas. What do I do?','Turn off the regulator, do not touch switches or flames, open doors and windows and step outside. If there is a fire, call 999 or 112. Then report it here and we will send someone.'],
 ['How do Moto Rewards work?','Points are counted on your phone number for every kilogram of gas delivered, whichever phone or computer you order from. Ask for your balance on WhatsApp, and tick “Use my Moto points” at checkout: the shop takes them off when it confirms your order.'],
 ['Can I get a refund?','Yes, for a faulty cylinder, a wrong delivery or a cancelled order. Report it here with your order number and we refund to your M-Pesa number.'],
 ['Do you deliver outside Juja?','We cover the Juja areas listed on Delivery and safety. Message us if you are nearby and we will tell you if we can reach you.'],
 ['How do I get a receipt?','Open My orders and tap Download receipt. Receipts are PDF files you can keep or send.'],
 ['Can I order for someone else?','Yes. Choose "Send as a gift" at checkout and enter their name, phone and address.'],
 ['How does a Gas Chama work?','A group contributes every week and one member receives a full cylinder each week, in turn, until everyone has had theirs.'],
 ['How long does a cylinder last?','It depends on your household. Open My gas to see an estimate that learns from your own refills, or weigh your cylinder for an exact reading.']
];
const SCRATCH = [['KSh 50 off your next order','50'],['Free delivery on your next order','FREE'],['Free gas lighter with your next order','LIGHTER'],['20 bonus Moto points','PTS20'],['KSh 100 off your next order','100'],['Better luck next time','NONE']];
