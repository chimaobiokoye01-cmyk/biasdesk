"""Markets covered and how each one reacts to the main drivers.
Edit this file to add or remove markets; everything else picks it up."""

# legs: (base_currency, quote_currency) for FX; for others, the currency whose events matter most.
# risk: how much the market behaves like a risk asset (stocks/crypto = 1, gold = safe haven -0.5, fx = 0)
MARKETS = [
    # ---- Indices
    dict(id='US100', name='US100', full='Nasdaq 100', cat='Indices', ccy='USD', risk=1.0, rate_sens=1.3, fred='NASDAQ100', yahoo='^NDX'),
    dict(id='US500', name='US500', full='S&P 500', cat='Indices', ccy='USD', risk=1.0, rate_sens=1.0, fred='SP500', yahoo='^GSPC'),
    dict(id='US30', name='US30', full='Dow Jones', cat='Indices', ccy='USD', risk=1.0, rate_sens=0.7, fred='DJIA', yahoo='^DJI'),
    dict(id='GER40', name='GER40', full='DAX 40', cat='Indices', ccy='EUR', risk=1.0, rate_sens=0.8, yahoo='^GDAXI'),
    # ---- Currencies (base/quote)
    dict(id='EURUSD', name='EUR/USD', full='Euro vs US Dollar', cat='Currencies', base='EUR', quote='USD', risk=0.0, fred='DEXUSEU', yahoo='EURUSD=X'),
    dict(id='GBPUSD', name='GBP/USD', full='Pound vs US Dollar', cat='Currencies', base='GBP', quote='USD', risk=0.0, fred='DEXUSUK', yahoo='GBPUSD=X'),
    dict(id='USDJPY', name='USD/JPY', full='US Dollar vs Yen', cat='Currencies', base='USD', quote='JPY', risk=0.3, fred='DEXJPUS', yahoo='JPY=X'),
    dict(id='AUDUSD', name='AUD/USD', full='Aussie vs US Dollar', cat='Currencies', base='AUD', quote='USD', risk=0.5, fred='DEXUSAL', yahoo='AUDUSD=X'),
    dict(id='USDCAD', name='USD/CAD', full='US Dollar vs Loonie', cat='Currencies', base='USD', quote='CAD', risk=-0.2, fred='DEXCAUS', yahoo='CAD=X'),
    dict(id='USDCHF', name='USD/CHF', full='US Dollar vs Franc', cat='Currencies', base='USD', quote='CHF', risk=0.2, fred='DEXSZUS', yahoo='CHF=X'),
    dict(id='NZDUSD', name='NZD/USD', full='Kiwi vs US Dollar', cat='Currencies', base='NZD', quote='USD', risk=0.5, fred='DEXUSNZ', yahoo='NZDUSD=X'),
    # ---- Commodities
    dict(id='XAUUSD', name='Gold', full='XAU/USD', cat='Commodities', ccy='USD', risk=-0.5, rate_sens=1.0, gold=True, yahoo='GC=F'),
    dict(id='XAGUSD', name='Silver', full='XAG/USD', cat='Commodities', ccy='USD', risk=0.0, rate_sens=0.8, gold=True, yahoo='SI=F'),
    dict(id='USOIL', name='Oil', full='US crude (WTI)', cat='Commodities', ccy='USD', risk=0.6, rate_sens=0.3, oil=True, fred='DCOILWTICO', yahoo='CL=F'),
    # ---- Crypto
    dict(id='BTC', name='Bitcoin', full='BTC/USD', cat='Crypto', ccy='USD', risk=1.2, rate_sens=1.0, fred='CBBTCUSD', yahoo='BTC-USD'),
    dict(id='ETH', name='Ethereum', full='ETH/USD', cat='Crypto', ccy='USD', risk=1.3, rate_sens=1.0, yahoo='ETH-USD'),
    # ---- Stocks: the 20 biggest US names (follow US macro drivers plus their own earnings)
    dict(id='NVDA', name='Nvidia', full='NVDA', cat='Stocks', ccy='USD', risk=1.2, rate_sens=1.3, ticker='NVDA', yahoo='NVDA'),
    dict(id='AAPL', name='Apple', full='AAPL', cat='Stocks', ccy='USD', risk=1.0, rate_sens=1.1, ticker='AAPL', yahoo='AAPL'),
    dict(id='MSFT', name='Microsoft', full='MSFT', cat='Stocks', ccy='USD', risk=1.0, rate_sens=1.1, ticker='MSFT', yahoo='MSFT'),
    dict(id='AMZN', name='Amazon', full='AMZN', cat='Stocks', ccy='USD', risk=1.1, rate_sens=1.2, ticker='AMZN', yahoo='AMZN'),
    dict(id='GOOGL', name='Alphabet (Google)', full='GOOGL', cat='Stocks', ccy='USD', risk=1.1, rate_sens=1.2, ticker='GOOGL', yahoo='GOOGL'),
    dict(id='META', name='Meta', full='META', cat='Stocks', ccy='USD', risk=1.2, rate_sens=1.2, ticker='META', yahoo='META'),
    dict(id='AVGO', name='Broadcom', full='AVGO', cat='Stocks', ccy='USD', risk=1.2, rate_sens=1.3, ticker='AVGO', yahoo='AVGO'),
    dict(id='TSLA', name='Tesla', full='TSLA', cat='Stocks', ccy='USD', risk=1.3, rate_sens=1.3, ticker='TSLA', yahoo='TSLA'),
    dict(id='BRKB', name='Berkshire Hathaway', full='BRK.B', cat='Stocks', ccy='USD', risk=0.7, rate_sens=0.5, ticker='BRK.B', yahoo='BRK-B'),
    dict(id='JPM', name='JPMorgan Chase', full='JPM', cat='Stocks', ccy='USD', risk=0.9, rate_sens=0.4, ticker='JPM', yahoo='JPM'),
    dict(id='LLY', name='Eli Lilly', full='LLY', cat='Stocks', ccy='USD', risk=0.8, rate_sens=0.8, ticker='LLY', yahoo='LLY'),
    dict(id='V', name='Visa', full='V', cat='Stocks', ccy='USD', risk=0.9, rate_sens=0.8, ticker='V', yahoo='V'),
    dict(id='MA', name='Mastercard', full='MA', cat='Stocks', ccy='USD', risk=0.9, rate_sens=0.8, ticker='MA', yahoo='MA'),
    dict(id='WMT', name='Walmart', full='WMT', cat='Stocks', ccy='USD', risk=0.6, rate_sens=0.5, ticker='WMT', yahoo='WMT'),
    dict(id='ORCL', name='Oracle', full='ORCL', cat='Stocks', ccy='USD', risk=1.1, rate_sens=1.2, ticker='ORCL', yahoo='ORCL'),
    dict(id='NFLX', name='Netflix', full='NFLX', cat='Stocks', ccy='USD', risk=1.1, rate_sens=1.1, ticker='NFLX', yahoo='NFLX'),
    dict(id='XOM', name='Exxon Mobil', full='XOM', cat='Stocks', ccy='USD', risk=0.7, rate_sens=0.3, ticker='XOM', yahoo='XOM'),
    dict(id='COST', name='Costco', full='COST', cat='Stocks', ccy='USD', risk=0.7, rate_sens=0.8, ticker='COST', yahoo='COST'),
    dict(id='AMD', name='AMD', full='AMD', cat='Stocks', ccy='USD', risk=1.3, rate_sens=1.3, ticker='AMD', yahoo='AMD'),
    dict(id='PLTR', name='Palantir', full='PLTR', cat='Stocks', ccy='USD', risk=1.4, rate_sens=1.4, ticker='PLTR', yahoo='PLTR'),
]
CATEGORIES = ['Indices', 'Currencies', 'Commodities', 'Crypto', 'Stocks']

# Big US companies whose earnings move US100 / US500 even when we don't list the stock.
INDEX_MOVERS = {'NVDA', 'AAPL', 'MSFT', 'AMZN', 'GOOGL', 'GOOG', 'META', 'AVGO', 'TSLA', 'ORCL', 'ADBE', 'COST', 'NFLX', 'AMD', 'PLTR'}

# Central-bank names for plain-English lines
BANKS = {'USD': 'the Fed', 'EUR': 'the ECB', 'GBP': 'the Bank of England', 'JPY': 'the Bank of Japan', 'AUD': 'the RBA',
         'CAD': 'the Bank of Canada', 'CHF': 'the SNB', 'NZD': 'the RBNZ'}
COUNTRY = {'USD': 'US', 'EUR': 'Eurozone', 'GBP': 'UK', 'JPY': 'Japan', 'AUD': 'Australia', 'CAD': 'Canada', 'CHF': 'Switzerland', 'NZD': 'New Zealand'}

# Currencies people can follow as a whole ("everything about the euro")
CURRENCIES = [
    dict(code='USD', name='US dollar', country='United States'), dict(code='EUR', name='Euro', country='Euro area'),
    dict(code='GBP', name='British pound', country='United Kingdom'), dict(code='JPY', name='Japanese yen', country='Japan'),
    dict(code='AUD', name='Australian dollar', country='Australia'), dict(code='CAD', name='Canadian dollar', country='Canada'),
    dict(code='CHF', name='Swiss franc', country='Switzerland'), dict(code='NZD', name='New Zealand dollar', country='New Zealand'),
]
