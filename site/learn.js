// The guided course. One idea per card. Edit freely: the player renders whatever is here.
// Card types: idea {h,p,viz}, check {q,o,a,why}, sim, decoder.
// viz: {chain:[..]} | {vs:[[label,value],[label,value]], note} | {scale:[left,right]} | {chips:[..]} | {rows:[[a,b],..]}
window.COURSE = [
{ id:'surprise', title:'How news moves price', mins:3, cards:[
  {t:'idea', h:'Price moves on surprise', p:'Markets already expect the forecast. What moves price is the gap between the forecast and the actual number.',
   viz:{vs:[['Forecast','0.2%'],['Actual','0.4%']], note:'Bigger gap → bigger move'}},
  {t:'idea', h:'"Priced in"', p:'If everyone expects something, it is already in the price. When it happens, price may barely move, or even go the other way.',
   viz:{chain:['Everyone expects a cut','Traders buy early','Cut happens','Little reaction']}},
  {t:'idea', h:'The first spike lies', p:'In the first minutes after big news, spreads widen and price whips both ways. The real direction usually shows after things settle.'},
  {t:'idea', h:'Same news, different story', p:'Markets react to what the news means for interest rates. That is why "good" news can make stocks fall.'},
  {t:'check', q:'US CPI forecast 3.0%. It comes out at 3.0%. What usually happens?', o:['A huge move','Little reaction, focus shifts to the details','Gold always rallies'], a:1,
   why:'No surprise. Traders look at other parts of the report, like core CPI.'},
]},
{ id:'banks', title:'Central banks run the show', mins:4, cards:[
  {t:'idea', h:'The price of money', p:'Central banks set interest rates. Every currency, index, commodity and coin reacts to them.',
   viz:{rows:[['Fed','USD'],['ECB','EUR'],['Bank of England','GBP'],['Bank of Japan','JPY'],['RBA','AUD'],['Bank of Canada','CAD'],['SNB','CHF'],['RBNZ','NZD']]}},
  {t:'idea', h:'Higher rates, stronger currency', p:'Higher rates pay savers more, so money flows in.',
   viz:{chain:['Rates go up','Money flows in','Currency rises','Borrowing gets dearer','Stocks feel it']}},
  {t:'idea', h:'Hawkish vs dovish', p:'Hawkish = tough on inflation, rates stay high. Dovish = ready to cut. Tone can move price as much as the decision.',
   viz:{scale:['Dovish: cuts','Hawkish: hikes']}},
  {t:'idea', h:'The decision is half the story', p:'The rate comes first. The statement and press conference follow. For the Fed: decision about 8 PM WAT, press conference 30 minutes later (an hour earlier in US summer).'},
  {t:'check', q:'The Fed holds rates but says more hikes are possible. That is…', o:['Dovish','Hawkish','Neutral'], a:1, why:'Hinting at more hikes is hawkish. Usually the dollar rises, gold and US100 fall.'},
  {t:'check', q:'The ECB cuts rates unexpectedly. EUR/USD most likely…', o:['Rises','Falls','Doesn’t care'], a:1, why:'Lower euro rates make the euro less attractive, so EUR/USD falls.'},
]},
{ id:'inflation', title:'Inflation: CPI, PCE, PPI', mins:4, cards:[
  {t:'idea', h:'CPI', p:'How fast everyday prices are rising. "y/y" compares with a year ago; "m/m" compares with last month.'},
  {t:'idea', h:'Core is what they watch', p:'Core CPI removes food and energy, which jump around. Core m/m is often the number that moves markets most.'},
  {t:'idea', h:'Hot inflation, step by step', p:'',
   viz:{chain:['CPI hotter than forecast','Rate cuts pushed back','Yields rise','Dollar up','Gold, US100, BTC down']}},
  {t:'idea', h:'The other two', p:'PCE: the Fed’s favourite inflation gauge, out monthly. PPI: prices businesses pay; an early hint for CPI.'},
  {t:'check', q:'US core CPI m/m: 0.4% vs 0.2% forecast. Gold usually…', o:['Rises','Falls','Is unaffected'], a:1, why:'Hot inflation lifts yields and the dollar. Gold pays no interest, so it falls.'},
]},
{ id:'jobs', title:'Jobs: NFP and unemployment', mins:4, cards:[
  {t:'idea', h:'NFP', p:'Non-Farm Payrolls: jobs the US added last month. Usually the first Friday, 2:30 PM WAT (1:30 PM in US summer).'},
  {t:'idea', h:'Strong jobs = rates stay high', p:'',
   viz:{chain:['Jobs beat forecast','Economy running hot','Fed keeps rates high','Dollar up']}},
  {t:'idea', h:'Read it backwards', p:'Unemployment rate and jobless claims are upside-down: a higher number is bad for the economy and weak for the currency.'},
  {t:'idea', h:'Wages and revisions', p:'Average hourly earnings feed inflation. Last month’s number also gets revised. A big revision can flip the reaction.'},
  {t:'check', q:'NFP beats, but unemployment rises and last month is revised down a lot. Expect…', o:['A clean dollar rally','A messy, two-way move','Nothing'], a:1, why:'Mixed signals. Price often spikes one way, then reverses as traders read the details.'},
]},
{ id:'growth', title:'Growth: GDP, PMI, retail sales', mins:3, cards:[
  {t:'idea', h:'GDP', p:'The size of the economy’s output. Released quarterly; the first estimate moves price the most.'},
  {t:'idea', h:'PMI', p:'A survey of business managers. Above 50 = growing. Below 50 = shrinking. Out early, so traders watch it closely.',
   viz:{scale:['Below 50: shrinking','Above 50: growing']}},
  {t:'idea', h:'Retail sales', p:'Consumers drive most of the US economy. Strong spending = strong economy.'},
  {t:'idea', h:'When good news is bad news', p:'If inflation is the worry, strong data means rates stay high, so stocks can fall. If recession is the worry, strong data lifts stocks.'},
  {t:'check', q:'Inflation is the big worry. US retail sales smash forecast. US100 might…', o:['Fall: rates stay high for longer','Always rise','Close the market'], a:0, why:'Strong data in an inflation scare pushes back rate cuts, which hurts rate-sensitive tech.'},
]},
{ id:'yields', title:'Bond yields and the dollar', mins:3, cards:[
  {t:'idea', h:'What a yield is', p:'The interest a government pays to borrow. When bond prices fall, yields rise.'},
  {t:'idea', h:'The two to watch', p:'US 2-year: follows Fed expectations. US 10-year: the world’s benchmark borrowing cost.'},
  {t:'idea', h:'Rising yields ripple out', p:'',
   viz:{chain:['US yields rise','Dollar attracts money','Gold loses appeal','Tech valuations squeezed']}},
  {t:'idea', h:'The dollar index', p:'DXY measures the dollar against six major currencies, mostly the euro. Strong DXY usually means weaker EUR/USD, GBP/USD and gold.'},
  {t:'check', q:'US 10-year yield jumps. EUR/USD usually…', o:['Rises','Falls'], a:1, why:'Higher US yields pull money into the dollar, so EUR/USD falls.'},
]},
{ id:'risk', title:'Risk-on, risk-off', mins:3, cards:[
  {t:'idea', h:'Market mood', p:'When traders feel brave they buy risk. When they get scared they run to safety.',
   viz:{rows:[['Risk-on','Stocks, crypto, AUD, NZD, oil'],['Risk-off','USD, JPY, CHF, gold, bonds']]}},
  {t:'idea', h:'VIX: the fear gauge', p:'VIX is calm under about 20, nervous above 20, panic above 30.'},
  {t:'idea', h:'Shocks', p:'War, bank failures, surprise tariffs: money leaves risk and runs to safe havens fast.',
   viz:{chain:['Shock headline','VIX jumps','Traders cut risk','Yen, franc, gold bid']}},
  {t:'check', q:'A sudden war headline hits. USD/JPY usually…', o:['Rises','Falls'], a:1, why:'The yen is a safe haven. It strengthens, so USD/JPY falls.'},
]},
{ id:'markets', title:'How each market reacts', mins:5, cards:[
  {t:'idea', h:'Forex pairs', p:'A pair is base vs quote. Good US news lifts USD: EUR/USD falls, USD/JPY rises.',
   viz:{rows:[['EUR/USD','falls when USD is strong'],['USD/JPY','rises when USD is strong']]}},
  {t:'idea', h:'Gold', p:'Pays no interest. Hates rising yields and a strong dollar. Loves fear and rate cuts.'},
  {t:'idea', h:'Oil', p:'Supply (OPEC+, US stock levels every Wednesday) and demand (growth). The Canadian dollar tends to follow oil.'},
  {t:'idea', h:'Indices', p:'Driven by rates and earnings. US100 is tech-heavy and the most rate-sensitive; US30 the least.'},
  {t:'idea', h:'Crypto', p:'Trades like high-risk tech: easy money helps, tight money hurts. Plus ETF flows and regulation news.'},
  {t:'idea', h:'Stocks', p:'Earnings and guidance. Guidance (what they expect next) often matters more than the results.'},
  {t:'sim'},
  {t:'check', q:'Fed cuts by surprise. Which is most likely to fall?', o:['Gold','USD','Bitcoin'], a:1, why:'Lower US rates make the dollar less attractive. Gold and Bitcoin usually benefit.'},
]},
{ id:'calendar', title:'Reading the calendar', mins:4, cards:[
  {t:'idea', h:'Impact', p:'High-impact events move price the most. Medium can move it. Low rarely does.',
   viz:{chips:['High','Medium','Low']}},
  {t:'idea', h:'Three numbers', p:'Previous = last time. Forecast = what’s expected. Actual = the release. Compare actual with forecast.'},
  {t:'decoder'},
  {t:'idea', h:'Watch the time zone', p:'Most US data lands at 2:30 PM WAT in winter and 1:30 PM WAT in US summer. Bias Desk shows everything in WAT.'},
  {t:'idea', h:'Speeches count', p:'A central banker’s speech has no number but can move price if the tone changes.'},
  {t:'check', q:'Forecast 0.3%, previous 0.5%, actual 0.4%. Versus expectations it’s…', o:['Softer','Hotter','In line'], a:1, why:'Actual is above the forecast, so it’s hotter than expected, even though it’s below previous.'},
]},
{ id:'routine', title:'Your weekly news routine', mins:3, cards:[
  {t:'idea', h:'Sunday: map the week', p:'Read This Week. Note the high-impact events for your markets and their WAT times.'},
  {t:'idea', h:'Before a release', p:'Know the forecast. Know your "if hot / if soft" scenario. Decide your risk before the number, not after.'},
  {t:'idea', h:'After a release', p:'Let the first spike settle. Check whether the move holds and whether the press conference agrees.'},
  {t:'idea', h:'Friday: review', p:'Open the recap. Did markets follow the data? If not, find what else drove them. That’s how the pattern sticks.'},
  {t:'idea', h:'Avoid', p:'', viz:{rows:[['Trading the headline blindly',''],['Oversized positions into high impact',''],['Believing one tweet','']]}},
  {t:'check', q:'Big US CPI in 10 minutes. The calm move is…', o:['Max lot size before it drops','Know the forecast and your scenarios, manage risk first','Ignore it'], a:1, why:'Preparation beats prediction.'},
]},
];

// What-if simulator: event + outcome -> effect on each market. +1 up, -1 down.
window.SIM = {
  markets:['USD','EUR/USD','USD/JPY','Gold','US100','Bitcoin','Oil'],
  events:{
    'US CPI':      {hot:'Hotter than forecast', soft:'Softer than forecast', fx:[1,-1,1,-1,-1,-1,0], why:'Inflation decides how long the Fed keeps rates high.'},
    'Fed decision':{hot:'Hawkish / no cut', soft:'Dovish / cut', fx:[1,-1,1,-1,-1,-1,-0.5], why:'US rates set the price of money for the world.'},
    'NFP (jobs)':  {hot:'Strong jobs', soft:'Weak jobs', fx:[1,-1,1,-1,-0.5,-0.5,0.5], why:'Strong jobs let the Fed keep rates high.'},
    'US GDP':      {hot:'Stronger growth', soft:'Weaker growth', fx:[1,-1,1,-0.5,0.5,0.5,1], why:'Growth lifts demand and profits, but can delay cuts.'},
    'ECB decision':{hot:'Hawkish', soft:'Dovish / cut', fx:[-0.5,1,0,0.5,0,0,0], why:'Euro rates move the euro, the biggest part of the dollar index.'},
    'Oil stocks (EIA)':{hot:'Big draw (less oil)', soft:'Big build (more oil)', fx:[0,0,0,0,0,0,1], why:'Falling US stockpiles mean tighter supply.'},
    'Geopolitical shock':{hot:'Escalation', soft:'De-escalation', fx:[1,-0.5,-1,1,-1,-1,1], why:'Fear sends money to safe havens: dollar, yen, gold.'},
  }
};
