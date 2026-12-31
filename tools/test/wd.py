import rdata,warnings,numpy as np,pandas as pd
warnings.filterwarnings('ignore')
B='mdlq/MDLQ-main/input_data/'
o=rdata.read_rds(B+'input_data_SAMPLE.RData'); WD=np.array(o['WD'],float); WS=np.array(o['WS'],float)
print('WD',np.nanmin(WD),np.nanpercentile(WD,[5,50,95]),np.nanmax(WD),'WS',np.nanmin(WS),np.nanmedian(WS),np.nanmax(WS))
S=pd.read_csv(B+'sensor_locations.csv').set_index('name'); P=pd.read_csv(B+'source_locations.csv').set_index('name')
kx=111320*np.cos(np.radians(40.5958)); ky=110950
def test(name,f):
    e=[]
    for p in P.index:
        sim=o[p].to_numpy(float); cols=[str(c) for c in o[p].columns]
        for i in range(0,len(WD),5):
            r=sim[i]
            if not np.isfinite(r).all() or r.max()<=0 or WS[i]<2 or not np.isfinite(WD[i]): continue
            s=cols[int(r.argmax())]
            b=np.degrees(np.arctan2((P.lon[p]-S.lon[s])*kx,(P.lat[p]-S.lat[s])*ky))
            e.append((b-f(WD[i])+540)%360-180)
    e=np.array(e); print(name,len(e),'median off',np.median(abs(e)).round(1),'within 45:',(abs(e)<45).mean().round(2))
d=np.degrees
test('degrees, from',lambda w:w); test('degrees, toward',lambda w:w+180)
test('radians, from',lambda w:d(w)); test('radians, toward',lambda w:d(w)+180)
test('radians math, toward',lambda w:90-d(w)+180); test('radians math, from',lambda w:90-d(w))
test('degrees math, toward',lambda w:270-w); test('degrees math, from',lambda w:90-w)
print('sim times vs obs', o['times'][0]); 
