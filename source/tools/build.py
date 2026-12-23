import json,sys,warnings,collections
from rdkit import Chem
from rdkit.Chem import AllChem, rdDepictor, rdMolDescriptors, rdCIPLabeler, Descriptors
from py2opsin import py2opsin
warnings.filterwarnings('ignore')
rdDepictor.SetPreferCoordGen(True)
rows=[]
for l in open('mols.txt'):
    if l.startswith('#') or not l.strip(): continue
    p=l.rstrip('\n').split(';'); assert len(p)==6,l
    rows.append(p)
ids=[r[0] for r in rows]; assert len(set(ids))==len(ids)
named=[r for r in rows if r[2]]
got=py2opsin([r[2].replace('|','') for r in named])
bad=0
for r,g in zip(named,got):
    a=Chem.CanonSmiles(r[1]); b=Chem.CanonSmiles(g) if g else None
    if a!=b: print('NAME?',r[0],r[2],a,b); bad+=1
print('names checked',len(named),'bad',bad)
def doubleSide(m,b,xy):
    i,j=b.GetBeginAtomIdx(),b.GetEndAtomIdx()
    ax,ay=xy[i];bx,by=xy[j]
    def side(k):
        x,y=xy[k]; return (bx-ax)*(y-ay)-(by-ay)*(x-ax)
    ri=[r for r in m.GetRingInfo().AtomRings() if i in r and j in r]
    if ri:
        r=min(ri,key=lambda r:(-sum(m.GetAtomWithIdx(k).GetIsAromatic() for k in r)/len(r),len(r)))
        cx=sum(xy[k][0] for k in r)/len(r); cy=sum(xy[k][1] for k in r)/len(r)
        return 1 if (bx-ax)*(cy-ay)-(by-ay)*(cx-ax)>0 else -1
    s=0
    for e,o in((i,j),(j,i)):
        nb=[n.GetIdx() for n in m.GetAtomWithIdx(e).GetNeighbors() if n.GetIdx()!=o]
        # terminal =O / =CH2 with two substituents on the other end -> centred
        for k in nb: s+=1 if side(k)>1e-3 else -1 if side(k)<-1e-3 else 0
    if s==0:
        # exocyclic or symmetrical: centred unless disubstituted trans/cis chain
        ni=m.GetAtomWithIdx(i).GetDegree()-1; nj=m.GetAtomWithIdx(j).GetDegree()-1
        if ni==1 and nj==1: return 1
        return 0
    return 1 if s>0 else -1
out={}
for id_,smi,name,cls,st,th in rows:
    m=Chem.MolFromSmiles(smi)
    f=rdMolDescriptors.CalcMolFormula(m)
    mh=Chem.AddHs(m); Chem.Kekulize(mh,clearAromaticFlags=True)
    sig=mh.GetNumBonds(); pi=sum({1:0,2:1,3:2}[int(b.GetBondTypeAsDouble())] for b in mh.GetBonds())
    rdCIPLabeler.AssignCIPLabels(m)
    cip=[(a.GetIdx(),a.GetProp('_CIPCode')) for a in m.GetAtoms() if a.HasProp('_CIPCode')]
    bz=[b.GetProp('_CIPCode') for b in m.GetBonds() if b.HasProp('_CIPCode')]
    d=Chem.Mol(m); Chem.Kekulize(d,clearAromaticFlags=True)
    # keep an explicit H on stereocentres so R/S can be read
    if cls in('rs','rs0') :
        cs=[a.GetIdx() for a in d.GetAtoms() if a.GetChiralTag()!=Chem.ChiralType.CHI_UNSPECIFIED and a.GetTotalNumHs()==1 and not any(n.GetAtomicNum()==1 for n in a.GetNeighbors())]
        if cs: d=Chem.AddHs(d,onlyOnAtoms=cs)
    rdDepictor.Compute2DCoords(d)
    d=Chem.Mol(d); Chem.WedgeMolBonds(d,d.GetConformer())
    c=d.GetConformer(); xy=[(c.GetAtomPosition(i).x,c.GetAtomPosition(i).y) for i in range(d.GetNumAtoms())]
    # scale so mean bond = 1
    import math
    if d.GetNumBonds():
        L=sum(math.dist(xy[b.GetBeginAtomIdx()],xy[b.GetEndAtomIdx()]) for b in d.GetBonds())/d.GetNumBonds()
        xy=[(x/L,-y/L) for x,y in xy]
    atoms=[]
    for a in d.GetAtoms():
        x,y=xy[a.GetIdx()]
        t=[a.GetSymbol(),round(x,2),round(y,2),a.GetTotalNumHs()]
        if a.GetFormalCharge(): t.append(a.GetFormalCharge())
        atoms.append(t)
    bonds=[]
    for b in d.GetBonds():
        o=int(b.GetBondTypeAsDouble()); w={Chem.BondDir.BEGINWEDGE:1,Chem.BondDir.BEGINDASH:2}.get(b.GetBondDir(),0) if o==1 else 0
        t=[b.GetBeginAtomIdx(),b.GetEndAtomIdx(),o]
        if o==2: t.append(doubleSide(d,b,xy))
        elif w: t.append(w)
        bonds.append(t)
    hyb=[{Chem.HybridizationType.SP3:3,Chem.HybridizationType.SP2:2,Chem.HybridizationType.SP:1}.get(a.GetHybridization(),0) if a.GetSymbol()=='C' else 0 for a in m.GetAtoms()]
    o=dict(n=name,c=cls,f=f,m=round(Descriptors.MolWt(m),2),s=sig,p=pi,a=atoms,b=bonds,h=hyb)
    if st:o['set']=st
    if th:o['th']=th
    if cip:o['cip']=cip
    if bz:o['ez']=bz
    o['smi']=Chem.MolToSmiles(m)
    out[id_]=o
# duplicate structures?
by=collections.defaultdict(list)
for k,v in out.items(): by[v['smi']].append(k)
print('dups',[v for v in by.values() if len(v)>1])
print({k:(v['s'],v['p']) for k,v in out.items() if k in('histidine','vitc','norethindrone')})
print({k:v.get('ez') for k,v in out.items() if v['c']=='ez'})
print({k:v.get('cip') for k,v in out.items() if v.get('cip')})
# 3D
def three(smi,seed=7,Hs=True):
    m=Chem.AddHs(Chem.MolFromSmiles(smi)); AllChem.EmbedMolecule(m,randomSeed=seed); AllChem.MMFFOptimizeMolecule(m,maxIters=2000)
    Chem.Kekulize(m,clearAromaticFlags=True)
    c=m.GetConformer(); n=m.GetNumAtoms(); P=[c.GetAtomPosition(i) for i in range(n)]
    cx=[sum(getattr(p,k) for p in P)/n for k in 'xyz']
    return dict(a=[[m.GetAtomWithIdx(i).GetSymbol(),round(P[i].x-cx[0],2),round(P[i].y-cx[1],2),round(P[i].z-cx[2],2)] for i in range(n)],
      b=[[b.GetBeginAtomIdx(),b.GetEndAtomIdx(),int(b.GetBondTypeAsDouble())] for b in m.GetBonds()])
D3={}
for k in ['methane','ethane','ethene','ethyne','propane','butane','benzene','ethanol','dme','acetone','ethanoic','ethylethanoate','methanamine','ethanamide','cisbut2ene','transbut2ene','butan2olR','butan2olS','2mb','22dmp','pentane','chexane','aspirin','vitc','caffeine','glycine','vanillin','urea']:
    D3[k]=three(dict((r[0],r[1]) for r in rows)[k])
for k,s in dict(ammonia='N',water='O',co2='O=C=O',ch2o='C=O',hcn='C#N',so2='O=S=O').items(): D3[k]=three(s)
import math as M
s3=M.sqrt(3)/2
def star(c,l,pts,o=1): return dict(a=[[c,0,0,0]]+[[l if isinstance(l,str) else l[i],*[round(v,2) for v in p]] for i,p in enumerate(pts)],b=[[0,i+1,o] for i in range(len(pts))])
D3['becl2']=star('Be','Cl',[(-1.8,0,0),(1.8,0,0)])
D3['bf3']=star('B','F',[(0,1.31,0),(1.31*s3,-.655,0),(-1.31*s3,-.655,0)])
D3['pcl5']=star('P','Cl',[(0,2.14,0),(0,-2.14,0),(2.02,0,0),(-1.01,0,2.02*s3),(-1.01,0,-2.02*s3)])
D3['sf6']=star('S','F',[(1.56,0,0),(-1.56,0,0),(0,1.56,0),(0,-1.56,0),(0,0,1.56),(0,0,-1.56)])
D3['butan2olS']=dict(a=[[e,-x,y,z] for e,x,y,z in D3['butan2olR']['a']],b=D3['butan2olR']['b'])
for v in out.values(): v.pop('smi')
import os; D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','src','data','')
import os; os.makedirs(D,exist_ok=True)
ks=list(out); h=len(ks)//2
for nm,part in(('mols-a',ks[:h]),('mols-b',ks[h:])): json.dump({k:out[k] for k in part},open(D+nm+'.json','w'),ensure_ascii=False,separators=(',',':'))
json.dump(D3,open(D+'mols3d.json','w'),separators=(',',':'))
print(len(out))
