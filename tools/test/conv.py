import rdata,warnings,csv,datetime as D,sys
import numpy as np, pandas as pd
warnings.filterwarnings('ignore')
B='mdlq/MDLQ-main/input_data/'
o=rdata.read_rds(B+'input_data_SAMPLE.RData'); g=rdata.read_rds(B+'ground_truth.RData')
t=pd.to_datetime(np.array(o['times'],float),unit='s') if np.issubdtype(np.array(o['times']).dtype,np.number) else pd.to_datetime(o['times'])
print(o['times'][:2],t[0],t[-1],g.dtypes.to_dict(),g['start'].iloc[0])
d=o['obs'].copy(); d.columns=[str(c) for c in d.columns]; d.insert(0,'t',t.strftime('%Y-%m-%dT%H:%MZ')); d['wd']=(270-np.degrees(np.array(o['WD'],float)))%360; d['ws']=o['WS']; d.to_csv('m24.csv',index=False)
for c in('start','end'): g[c]=pd.to_datetime(g[c],unit='s') if np.issubdtype(g[c].dtype,np.number) else pd.to_datetime(g[c],utc=True).dt.tz_localize(None)
g=g[(g.end>=t[0])&(g.start<=t[-1])]; g=g.rename(columns={'EG4W':'Wellhead.West','EG4S':'Separator.West','EG4T':'Tanks','EG5W':'Wellhead.East','EG5S':'Separator.East'})
r=[[a.start,a.end,s] for _,a in g.iterrows() for s in g.columns[2:] if a[s]==a[s] and a[s]>0]
pd.DataFrame(r,columns=['start','end','place']).to_csv('r24.csv',index=False); print(len(g),len(r))
C='dlq/DLQ-main/input_data/'; a=pd.read_csv(C+'ADED_data_clean_SAMPLE.csv'); a['time']=pd.to_datetime(a.time)
p=a.pivot_table(index='time',columns='name',values='methane'); w=a.dropna(subset=['wind.direction','wind.speed']); q=np.radians(w['wind.direction']); w=w.assign(u=w['wind.speed']*np.sin(q),v=w['wind.speed']*np.cos(q)).groupby('time')[['u','v']].mean(); p['wd']=np.degrees(np.arctan2(w.u,w.v))%360; p['ws']=np.hypot(w.u,w.v)
p.index=p.index.strftime('%Y-%m-%dT%H:%MZ'); p.index.name='t'; p.to_csv('m22.csv')
l=pd.read_csv(C+'leak_data.csv'); print(l.tc_EquipmentGroupID.value_counts().to_dict(), l.tc_ExpStartDatetime.iloc[0])
l.to_csv('l22.csv',index=False); print(p.shape,p.index[0],p.index[-1])
