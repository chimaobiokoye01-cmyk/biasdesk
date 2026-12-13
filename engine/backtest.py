"""Weekly bias backtest, 2019-2026, FRED data only.
Question: do last week's macro driver moves (known on Sunday) call next week's index direction
better than the naive 'always bullish' baseline?"""
import pandas as pd, numpy as np
def load(s):
    d = pd.read_csv(f'data/{s}.csv'); d.columns = ['date', s]
    d['date'] = pd.to_datetime(d['date']); d[s] = pd.to_numeric(d[s], errors='coerce')
    return d.set_index('date')[s]
S = ['NASDAQ100','SP500','DJIA','DGS10','DGS2','DTWEXBGS','VIXCLS','DCOILWTICO','CBBTCUSD']
df = pd.concat([load(s) for s in S], axis=1).ffill()
w = df.resample('W-FRI').last()
w = w[(w.index >= '2019-01-01') & (w.index <= '2026-12-04')]
X = pd.DataFrame(index=w.index)
X['d10y'] = w['DGS10'].diff()               # pts
X['d2y'] = w['DGS2'].diff()
X['dusd'] = w['DTWEXBGS'].pct_change()
X['dvix'] = w['VIXCLS'].diff()
X['doil'] = w['DCOILWTICO'].pct_change()
idx = {'US100':'NASDAQ100','US500':'SP500','US30':'DJIA','BTC':'CBBTCUSD'}
rows = []
split = '2023-01-01'
for name, col in idx.items():
    r = w[col].pct_change()
    X[name+'_ret'] = r
    nxt = r.shift(-1)
    D = X.copy(); D['next'] = nxt; D['own'] = r; D['own4'] = w[col].pct_change(4)
    D = D.dropna(subset=['d10y','dusd','dvix','next','own','own4'])
    up = (D['next'] > 0)
    base = up.mean()
    def hit(sig):  # sig: +1 bull, -1 bear, 0 neutral(skip)
        m = sig != 0
        return ((np.sign(D.loc[m,'next']) == sig[m]).mean(), m.mean())
    # pre-registered rule: rising yields, rising dollar, rising fear = bearish for risk assets
    score = -np.sign(D['d10y']) - np.sign(D['dusd']) - np.sign(D['dvix'])
    rule = np.sign(score).astype(int)
    strong = pd.Series(np.where(score.abs() == 3, np.sign(score), 0), index=D.index)
    out = {'market': name, 'weeks': len(D), 'baseline_up%': round(100*base,1)}
    for lbl, sig in [('macro_rule', rule), ('macro_rule_strong_only', strong),
                     ('yields_only', -np.sign(D['d10y']).astype(int)), ('dollar_only', -np.sign(D['dusd']).astype(int)),
                     ('fear_only', -np.sign(D['dvix']).astype(int)), ('momentum_1w', np.sign(D['own']).astype(int)),
                     ('reversal_1w', -np.sign(D['own']).astype(int)), ('trend_4w', np.sign(D['own4']).astype(int))]:
        h, cov = hit(pd.Series(sig, index=D.index))
        ins = D.index < split
        h_in = ((np.sign(D.loc[ins & (sig!=0),'next']) == pd.Series(sig,index=D.index)[ins & (sig!=0)]).mean())
        h_out = ((np.sign(D.loc[~ins & (sig!=0),'next']) == pd.Series(sig,index=D.index)[~ins & (sig!=0)]).mean())
        out[lbl] = f'{100*h:.1f}% (cov {100*cov:.0f}%, 19-22 {100*h_in:.0f} / 23-26 {100*h_out:.0f})'
    # edge test vs baseline on bull-only calls: when rule says bull, how often up vs baseline
    bull = rule == 1; bear = rule == -1
    out['up%_when_rule_bull'] = round(100*up[bull].mean(),1); out['up%_when_rule_bear'] = round(100*up[bear].mean(),1)
    out['avg_next_ret_bull%'] = round(100*D.loc[bull,'next'].mean(),2); out['avg_next_ret_bear%'] = round(100*D.loc[bear,'next'].mean(),2)
    rows.append(out)
for o in rows:
    print('\n'.join(f'{k}: {v}' for k,v in o.items())); print('-'*40)
