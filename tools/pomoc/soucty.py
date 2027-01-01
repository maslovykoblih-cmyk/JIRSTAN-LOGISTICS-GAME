# soucty.py <soubory.json> <složka>   porovná nahranou složku s tím, co je na Vercelu (výpis z vercel api /v6/deployments/<id>/files)
import json,os,hashlib,sys
t=open(sys.argv[1]).read(); r=sys.argv[2]; d=json.loads(t[min(i for i in (t.find('['),t.find('{')) if i>=0):])
got={}
def w(n,p):
    for x in n:
        q=p+[x['name']]
        if x.get('children') is not None and x['type']=='directory': w(x['children'],q)
        elif x['type']=='file': got['/'.join(q)]=x.get('uid')
w(d if isinstance(d,list) else d['files'],[])
got={(k[4:] if k.startswith('src/') else k):v for k,v in got.items()}
loc={os.path.relpath(os.path.join(a,f),r):hashlib.sha1(open(os.path.join(a,f),'rb').read()).hexdigest() for a,_,c in os.walk(r) for f in c if '.vercel' not in a}
print('místně',len(loc),'na webu',len(got),'jiné:',[k for k in loc if got.get(k)!=loc[k]][:10])
