"""Exam-prep data for isomers. Every answer is computed with RDKit, never typed by hand.
Run from this folder: python3 iso.py  ->  ../src/data/iso.json"""
import json, re, math, itertools, os
from rdkit import Chem, RDLogger
from rdkit.Chem import AllChem, rdDepictor, rdMolDescriptors, rdCIPLabeler
import warnings; warnings.filterwarnings('ignore')
from rdkit.Chem.EnumerateStereoisomers import EnumerateStereoisomers, StereoEnumerationOptions
RDLogger.DisableLog('rdApp.*'); rdDepictor.SetPreferCoordGen(True)
can = Chem.CanonSmiles
F = lambda s: rdMolDescriptors.CalcMolFormula(Chem.MolFromSmiles(s))
def text_formula(t):
    """count atoms in a condensed formula such as CH3CH(CH3)CH2OH or (CH3)2CHOH"""
    t = re.sub('[=≡-]', '', t); st = [{}]; i = 0
    while i < len(t):
        if t[i] == '(': st.append({}); i += 1; continue
        if t[i] == ')':
            m = re.match(r'\d*', t[i+1:]); k = int(m.group() or 1); d = st.pop(); i += 1 + len(m.group())
            for e, n in d.items(): st[-1][e] = st[-1].get(e, 0) + n * k
            continue
        m = re.match(r'([A-Z][a-z]?)(\d*)', t[i:]); st[-1][m[1]] = st[-1].get(m[1], 0) + int(m[2] or 1); i += len(m.group())
    d = st[0]; o = [e for e in ('C', 'H') if e in d] + sorted(e for e in d if e not in 'CH'); return ''.join(e + (str(d[e]) if d[e] > 1 else '') for e in o)

# ---------- part 1: structural isomers from condensed formulas ----------
M = {}
for l in '''CH3CH2CH2CH3|CCCC
CH3CH(CH3)CH3|CC(C)C
CH3CH2CH2CH2CH3|CCCCC
(CH3)2CHCH2CH3|CC(C)CC
CH3CH2CH(CH3)2|CCC(C)C
C(CH3)4|CC(C)(C)C
CH3(CH2)4CH3|CCCCCC
CH3CH(CH3)CH2CH2CH3|CC(C)CCC
(CH3)3CCH2CH3|CC(C)(C)CC
(CH3)2CHCH(CH3)2|CC(C)C(C)C
CH3CH2CH2OH|CCCO
CH3CH(OH)CH3|CC(O)C
(CH3)2CHOH|CC(O)C
CH3CH2OCH3|CCOC
CH3CH2OH|CCO
CH3OCH3|COC
CH3CH2CH2CH2OH|CCCCO
CH3CH2CH(OH)CH3|CCC(O)C
CH3CH(OH)CH2CH3|CC(O)CC
CH3CH2CH2CH2CH2OH|CCCCCO
CH3CH2CH(OH)CH2CH3|CCC(O)CC
CH3CH2OCH2CH3|CCOCC
CH3OCH2CH2CH3|COCCC
CH3OCH2CH2CH2CH3|COCCCC
CH3CH2OCH2CH2CH3|CCOCCC
CH3CH2CHO|CCC=O
CH3COCH3|CC(C)=O
CH3CH2CH2CHO|CCCC=O
(CH3)2CHCHO|CC(C)C=O
CH3COCH2CH3|CC(=O)CC
CH3CH2COOH|CCC(=O)O
CH3COOCH3|CC(=O)OC
HCOOCH2CH3|O=COCC
HCOOCH3|O=COC
CH3COOH|CC(=O)O
CH3CH2CH2COOH|CCCC(=O)O
(CH3)2CHCOOH|CC(C)C(=O)O
CH3COOCH2CH3|CC(=O)OCC
CH3CH2COOCH3|CCC(=O)OC
HCOOCH2CH2CH3|O=COCCC
CH3CH2CH2CH2COOH|CCCCC(=O)O
(CH3)2CHCH2COOH|CC(C)CC(=O)O
CH3COOCH2CH2CH3|CC(=O)OCCC
CH3CH2COOCH2CH3|CCC(=O)OCC
CH2=CHCH2CH3|C=CCC
CH3CH=CHCH3|CC=CC
CH2=C(CH3)2|C=C(C)C
CH2=CHCH2CH2CH3|C=CCCC
CH3CH=CHCH2CH3|CC=CCC
CH≡CCH2CH3|C#CCC
CH3C≡CCH3|CC#CC
CH2=CHCH=CH2|C=CC=C
CH≡CCH2CH2CH3|C#CCCC
CH3C≡CCH2CH3|CC#CCC
CH3CH2CH2Cl|CCCCl
CH3CHClCH3|CC(Cl)C
CH3CH2CH2CH2Br|CCCCBr
CH3CH2CHBrCH3|CCC(Br)C
CH2ClCH2Cl|ClCCCl
CH3CHCl2|CC(Cl)Cl
CH3CH2CH2NH2|CCCN
CH3CH(NH2)CH3|CC(N)C
CH3CH2NHCH2CH3|CCNCC
CH3NHCH2CH2CH3|CNCCC
CH3CH2CH3|CCC
CH3CH2CH2CH2CH2Cl|CCCCCCl
CH3CH2CHClCH2CH3|CCC(Cl)CC'''.split('\n'):
    t, s = l.split('|'); assert text_formula(t) == F(s), (t, text_formula(t), F(s)); M[t] = s
FG = dict(acid='[CX3](=O)[OX2H]', ester='[CX3](=O)[OX2][#6]', ald='[CX3H1,CX3H2](=O)[#6,H]', ket='[#6][CX3](=O)[#6]', alc='[CX4][OX2H]', eth='[CX4][OX2][CX4]', ene='C=C', yne='C#C', hal='[F,Cl,Br]', am='[NX3]')
FG = {k: Chem.MolFromSmarts(v) for k, v in FG.items()}
TH = dict(acid='กรดคาร์บอกซิลิก', ester='เอสเทอร์', ald='แอลดีไฮด์', ket='คีโตน', alc='แอลกอฮอล์', eth='อีเทอร์', ene='แอลคีน', yne='แอลไคน์', hal='แฮไลด์', am='เอมีน')
def sig(s):
    m = Chem.MolFromSmiles(s); d = {k: len(m.GetSubstructMatches(p)) for k, p in FG.items()}
    if d['ester']: d['eth'] = 0; d['ald'] = 0
    if d['acid']: d['ald'] = 0
    return {k: v for k, v in d.items() if v}
def skeleton(s):  # carbon frame only, all bonds single, broken at O/N
    m = Chem.RWMol(Chem.MolFromSmiles(s))
    for a in sorted([a.GetIdx() for a in m.GetAtoms() if a.GetSymbol() != 'C'], reverse=True): m.RemoveAtom(a)
    for b in m.GetBonds(): b.SetBondType(Chem.BondType.SINGLE)
    for a in m.GetAtoms(): a.SetNoImplicit(False); a.SetNumExplicitHs(0)
    m = m.GetMol(); Chem.SanitizeMol(m); return Chem.MolToSmiles(m)
kind = lambda d: 'ไดอีน (พันธะคู่ 2 ที่)' if d == {'ene': 2} else TH[[*d][0]]
def relate(x, y):
    a, b = M[x], M[y]
    if can(a) == can(b): return 'none', 'เป็นสารเดียวกัน แค่เขียนคนละแบบ ลองวาดโครงแล้วจะได้รูปเดียวกัน'
    if F(a) != F(b): return 'none', f'สูตรโมเลกุลต่างกัน คือ ${F(a)}$ และ ${F(b)}$'
    A, B = sig(a), sig(b); f = f'สูตรโมเลกุล ${F(a)}$ เหมือนกัน '
    if A != B:
        if len(A) != 1 or len(B) != 1: return None, ''
        return 'func', f + f'แต่หมู่ฟังก์ชันต่างกัน เป็น{kind(A)}กับ{kind(B)}'
    sa, sb = skeleton(a), skeleton(b); k = [*A][0] if A else ''
    if '.' in sa or k in ('eth', 'ester'):  # a group sitting between carbons
        pa, pb = (sorted(len(p) for p in q.split('.')) for q in (sa, sb))
        return ('meta', f + f'เป็น{TH[k]}เหมือนกัน แต่จำนวน C สองข้างของ {"N" if k == "am" else "O" if k == "eth" else "–COO–"} ต่างกัน') if pa != pb and not re.search(r'\(', sa + sb) else (None, '')
    if sa == sb: return ('pos', f + ('โครง C เหมือนกัน ต่างกันที่ตำแหน่งของ' + ('พันธะคู่' if k == 'ene' else 'พันธะสาม' if k == 'yne' else {'alc': 'หมู่ –OH', 'hal': 'แฮโลเจน', 'am': 'หมู่ –$NH2$'}.get(k, 'หมู่')))) if k in ('ene', 'yne', 'alc', 'hal', 'am') else (None, '')
    # different frames: only clear-cut when there is no group, or the group must be at the chain end
    return ('skel', f + f'เป็น{TH[k] if k else "แอลเคน"}เหมือนกัน แต่โครงโซ่คาร์บอนต่างกัน (โซ่ตรงหรือแตกกิ่งไม่เหมือนกัน)') if not A or k in ('acid', 'ald') or {x, y} == {'CH2=CHCH2CH3', 'CH2=C(CH3)2'} else (None, '')
p1 = []
for x, y in itertools.combinations(M, 2):
    r, e = relate(x, y)
    if r == 'none' and F(M[x]) != F(M[y]):  # keep only tempting near misses
        ca, cb = M[x].count('C') - M[x].count('Cl'), M[y].count('C') - M[y].count('Cl')
        if ca != cb or re.sub(r'\d', '', F(M[x])) != re.sub(r'\d', '', F(M[y])) or ca < 3: continue
    if r: p1.append([x, y, r, e])
print('part1', {k: sum(1 for p in p1 if p[2] == k) for k in ('skel', 'pos', 'func', 'meta', 'none')})

# ---------- drawing ----------
def side(m, b, xy):
    i, j = b.GetBeginAtomIdx(), b.GetEndAtomIdx(); (ax, ay), (bx, by) = xy[i], xy[j]
    sd = lambda k: (bx-ax)*(xy[k][1]-ay) - (by-ay)*(xy[k][0]-ax)
    R = [r for r in m.GetRingInfo().AtomRings() if i in r and j in r]
    if R:
        r = min(R, key=len); return 1 if sum(sd(k) for k in r) > 0 else -1
    s = 0
    for e, o in ((i, j), (j, i)):
        for n in m.GetAtomWithIdx(e).GetNeighbors():
            if n.GetIdx() != o: s += 1 if sd(n.GetIdx()) > 1e-3 else -1
    if s == 0: return 1 if m.GetAtomWithIdx(i).GetDegree() == 2 and m.GetAtomWithIdx(j).GetDegree() == 2 else 0
    return 1 if s > 0 else -1
def draw(m, ref=None, showH=False):
    d = Chem.Mol(m); Chem.Kekulize(d, clearAromaticFlags=True)
    if showH:
        cs = [a.GetIdx() for a in d.GetAtoms() if a.GetChiralTag() != Chem.ChiralType.CHI_UNSPECIFIED and a.GetTotalNumHs() == 1]
        d = Chem.AddHs(d, onlyOnAtoms=cs)
    if ref is not None: rdDepictor.GenerateDepictionMatching2DStructure(d, ref, [(k, k) for k in range(d.GetNumAtoms())])
    else: rdDepictor.Compute2DCoords(d)
    raw = Chem.Mol(d); d = Chem.Mol(d); Chem.WedgeMolBonds(d, d.GetConformer()); c = d.GetConformer()
    xy = [(c.GetAtomPosition(i).x, c.GetAtomPosition(i).y) for i in range(d.GetNumAtoms())]
    L = sum(math.dist(xy[b.GetBeginAtomIdx()], xy[b.GetEndAtomIdx()]) for b in d.GetBonds()) / d.GetNumBonds(); xy = [(x/L, -y/L) for x, y in xy]
    A = [[a.GetSymbol(), round(xy[a.GetIdx()][0], 2), round(xy[a.GetIdx()][1], 2), a.GetTotalNumHs()] for a in d.GetAtoms()]; B = []
    for b in d.GetBonds():
        o = int(b.GetBondTypeAsDouble()); t = [b.GetBeginAtomIdx(), b.GetEndAtomIdx(), o]
        w = {Chem.BondDir.BEGINWEDGE: 1, Chem.BondDir.BEGINDASH: 2}.get(b.GetBondDir(), 0) if o == 1 else 0
        if o == 2: t.append(side(d, b, xy))
        elif w: t.append(w)
        B.append(t)
    # the picture must read back as the same stereoisomer
    chk = Chem.MolFromMolBlock(Chem.MolToMolBlock(d), removeHs=True); assert can(Chem.MolToSmiles(chk)) == can(Chem.MolToSmiles(m)), Chem.MolToSmiles(m)
    return dict(a=A, b=B), raw

# ---------- part 2: find the chiral carbons ----------
P2 = '''CCC(C)O|CCC(O)CC|CCC(C)CCC|CC(C)CC|CC(O)C(=O)O|CC(N)C(=O)O|NCC(=O)O|CC(Cl)C(C)O|CC(Br)C(Br)CC|OCC(O)CO|CC(O)CO|CC1CCCCC1O|CC1CCCCC1|CC1CCC(C)CC1|CC1CCCC(O)C1|CC(C)CC(C)O|CC(C)C(C)CC|CCC(C)(C)O|CC(C)(Br)CCC|CCC(C)(Cl)CCC|CC1CCC(C(C)C)C(O)C1|CC(Cc1ccc(CC(C)C)cc1)C|CC(C)Cc1ccc(C(C)C(=O)O)cc1|CC(N)Cc1ccccc1|CC(O)c1ccccc1|CC(C)c1ccccc1|C=CC(C)O|C=CC(C)CC|CC(C)C=O|CCC(C)C=O|CC(C)C(=O)CC|CCC(C)C(C)=O|OCC(O)C(O)C=O|CC(O)C(O)C(=O)O|OC(CO)C(O)C(O)CO|CC1CCC1C|ClC1CCCC1Br|CC1(C)CCCC1O|CC(C)CCC(C)Br|C#CC(C)CC|CC(Br)CCCl|CCOC(C)CC|CC(C)OC(C)C|COC(C)C=O|CC(F)(Cl)Br|CC1=CCC(C(C)=C)CC1|CC(N)C(C)C|CCC(N)CC|O=CC(O)CO|CC(O)CC(C)C'''.split('|')
def groups(m, i):
    """readable names of the four groups on carbon i, or None when one of them is a ring path or a long chain"""
    a = m.GetAtomWithIdx(i); out = ['H'] * a.GetTotalNumHs()
    if a.IsInRing(): return None
    for n in a.GetNeighbors():
        w = Chem.RWMol(m); w.RemoveBond(i, n.GetIdx()); part = next(p for p in Chem.GetMolFrags(w) if n.GetIdx() in p)
        # rooted condensed name, built outward from the attachment atom
        def name(k, prev):
            at = m.GetAtomWithIdx(k); kids = [x.GetIdx() for x in at.GetNeighbors() if x.GetIdx() != prev]
            if at.IsInRing(): return 'C6H5' if at.GetIsAromatic() and len(part) == 6 else None
            if any(m.GetBondBetweenAtoms(k, x).GetBondTypeAsDouble() != 1 for x in kids):
                q = {m.GetBondBetweenAtoms(k, x).GetBondTypeAsDouble(): x for x in kids}
                if 2 in q and m.GetAtomWithIdx(q[2]).GetSymbol() == 'O':
                    r = [x for x in kids if x != q[2]]
                    return 'CHO' if not r else 'COOH' if m.GetAtomWithIdx(r[0]).GetSymbol() == 'O' else (lambda t: t and 'CO' + t)(name(r[0], k))
                return {2: 'CH=CH2', 3: 'C≡CH'}[max(q)] if len(kids) == 1 and m.GetAtomWithIdx(kids[0]).GetDegree() == 1 else None
            h = at.GetTotalNumHs(); me = at.GetSymbol() + ('H' + (str(h) if h > 1 else '') if h else '')
            if not kids: return me
            ns = [name(x, k) for x in kids]
            if None in ns: return None
            if len(ns) == 1: return me + ns[0]
            if len(ns) == 2 and ns[0] == ns[1]: return me + '(' + ns[0] + ')2'
            ns.sort(key=len); return me + ''.join('(' + x + ')' for x in ns[:-1]) + ns[-1]
        t = name(n.GetIdx(), i)
        if t is None or len(t) > 12: return None
        out.append('C2H5' if t == 'CH2CH3' else t)
    assert len(set(out)) == 4, (Chem.MolToSmiles(m), out); return out
p2 = []
for s in dict.fromkeys(can(x) for x in P2):
    m = Chem.MolFromSmiles(s); iso = Chem.FindMolChiralCenters(m, includeUnassigned=True, useLegacyImplementation=False)
    # classroom definition: carbon with four different groups (checked by graph symmetry)
    rank = None; ch = []
    for a in m.GetAtoms():
        if a.GetSymbol() != 'C' or a.GetHybridization() != Chem.HybridizationType.SP3 or a.GetTotalNumHs() > 1 or a.GetDegree() + a.GetTotalNumHs() != 4: continue
        fr = []
        for n in a.GetNeighbors():
            # group seen from this carbon = whole molecule rooted at the neighbour with this carbon marked
            w = Chem.RWMol(m); w.GetAtomWithIdx(a.GetIdx()).SetIsotope(99); w.GetAtomWithIdx(n.GetIdx()).SetAtomMapNum(1); fr.append(Chem.MolToSmiles(w))
        if len(set(fr)) == len(fr): ch.append(a.GetIdx())
    extra = [i for i, _ in iso if i not in ch]
    if extra and (ch or not all(m.GetAtomWithIdx(i).IsInRing() for i in extra)): print('  skipped (pseudo-asymmetric)', s); continue
    assert extra or set(i for i, _ in iso) == set(ch), (s, iso, ch)
    p2.append(dict(m=draw(m)[0], k=ch, g=[groups(m, i) for i in ch], r=int(bool(extra))))
print('part2', len(p2), {n: sum(1 for x in p2 if len(x['k']) == n) for n in range(5)})

# ---------- part 3: which condensed formulas can be cis/trans, and rings ----------
P3 = '''CH3CH=CHCH3|CC=CC
CH3CH=CHCH2CH3|CC=CCC
CH3CH2CH=CHCH2CH3|CCC=CCC
CH3CH=C(CH3)2|CC=C(C)C
CH2=CHCH2CH3|C=CCC
CH2=C(CH3)CH2CH3|C=C(C)CC
(CH3)2C=C(CH3)2|CC(C)=C(C)C
CHCl=CHCl|ClC=CCl
CH2=CCl2|C=C(Cl)Cl
CHBr=CHBr|BrC=CBr
CH3CH=CHCl|CC=CCl
CH3CH=CHBr|CC=CBr
CH2=CHCl|C=CCl
CCl2=CHCH3|ClC(Cl)=CC
CH3CCl=CHCl|CC(Cl)=CCl
CH3CH=CHCOOH|CC=CC(=O)O
CH2=CHCOOH|C=CC(=O)O
HOOCCH=CHCOOH|OC(=O)C=CC(=O)O
(CH3)2CHCH=CHCH3|CC(C)C=CC
CH3CH2CH=C(CH3)2|CCC=C(C)C
CH3C≡CCH3|CC#CC
CH3CH=C(CH3)CH2CH3|CC=C(C)CC
CH3C(CH3)=CHCH2CH3|CC(C)=CCC
CH3CH2CH2CH3|CCCC
CH2ClCH2Cl|ClCCCl
CHF=CHF|FC=CF
CH3CH=CHCH=CH2|CC=CC=C
CH2=CHCH=CH2|C=CC=C'''.split('\n')
p3 = []
for l in P3:
    t, s = l.split('|'); assert text_formula(t) == F(s), t
    n = len(list(EnumerateStereoisomers(Chem.MolFromSmiles(s)))); why = None
    if n == 1 and '=' in t:  # name the repeated group
        for a in Chem.AddHs(Chem.MolFromSmiles(s)).GetAtoms():
            if a.GetSymbol() == 'C' and a.GetHybridization() == Chem.HybridizationType.SP2:
                m = a.GetOwningMol(); oth = [x for x in a.GetNeighbors() if m.GetBondBetweenAtoms(a.GetIdx(), x.GetIdx()).GetBondTypeAsDouble() == 1]
                nm = [x.GetSymbol() if x.GetSymbol() != 'C' else 'CH3' if x.GetDegree() == 4 and sum(y.GetSymbol() == 'H' for y in x.GetNeighbors()) == 3 else '?' for x in oth]
                if len(nm) == 2 and nm[0] == nm[1] != '?': why = nm[0]; break
        assert why, t
    p3.append([t, int(n > 1), 'ene' if '=' in t else 'yne' if '≡' in t else 'no', why])
print('part3', sum(x[1] for x in p3), 'yes of', len(p3))
alk = []
for s in 'CC=CC CC=CCC CCC=CCC CC=CCCC CCC=CCCC CC=CC(C)C CCC=CC(C)C CC(C)C=CC(C)C CC=CC(C)(C)C CC=CCCO CC=CC(=O)O ClC=CCl BrC=CBr CC=CCl CC=CBr OCC=CCO OC(=O)C=CC(=O)O CC=CC=O CC=Cc1ccccc1'.split():
    for x in EnumerateStereoisomers(Chem.MolFromSmiles(s)):
        rdCIPLabeler.AssignCIPLabels(x); z = [b.GetProp('_CIPCode') for b in x.GetBonds() if b.HasProp('_CIPCode')]; assert len(z) == 1
        b = next(b for b in x.GetBonds() if b.HasProp('_CIPCode')); assert all(b.GetBeginAtom().GetTotalNumHs() == 1 and e.GetTotalNumHs() == 1 for e in (b.GetEndAtom(),))
        alk.append([draw(x)[0], 'cis' if z[0] == 'Z' else 'trans'])  # one H on each carbon, so Z is the same as cis
for s in ['CC=C(C)C', 'C=CCC', 'C=C(C)CC', 'CC(C)=C(C)C', 'CCC=C(C)C', 'C=CC(C)C', 'ClC(Cl)=CC', 'CCC(CC)=CC', 'C=C1CCCC1', 'CCC=C(CC)CC']:
    assert len(list(EnumerateStereoisomers(Chem.MolFromSmiles(s)))) == 1; alk.append([draw(Chem.MolFromSmiles(s))[0], 'none'])
print('drawn alkenes', len(alk))
ring = []
for s in ['CC1CC1C', 'CC1CCC1C', 'CC1CC(C)C1', 'CC1CCCC1C', 'CC1CCCCC1C', 'CC1CCCC(C)C1', 'CC1CCC(C)CC1', 'ClC1CCC1Cl', 'ClC1CC(Br)C1', 'CC1CCCCC1O', 'OC1CCC(C)CC1', 'BrC1CCCC1Br', 'CC1CCC1Cl', 'OC1CCCCC1O']:
    seen = {}
    for iso in EnumerateStereoisomers(Chem.MolFromSmiles(s), options=StereoEnumerationOptions(unique=True)):
        iso = Chem.MolFromSmiles(Chem.MolToSmiles(iso)); r = iso.GetRingInfo().AtomRings()[0]; h = Chem.AddHs(iso); AllChem.EmbedMolecule(h, randomSeed=3); c = h.GetConformer().GetPositions()
        import numpy as np
        ctr = c[list(r)].mean(0); nrm = np.linalg.svd(c[list(r)] - ctr)[2][2]; up = []
        for i in r:
            x = [n.GetIdx() for n in iso.GetAtomWithIdx(i).GetNeighbors() if n.GetIdx() not in r]
            if x: H = [n.GetIdx() for n in h.GetAtomWithIdx(i).GetNeighbors() if n.GetSymbol() == 'H'][0]; up.append(np.dot(c[x[0]] - c[H], nrm) > 0)
        kind = 'cis' if up[0] == up[1] else 'trans'
        if kind in seen: continue
        pic, _ = draw(iso); w = [b for b in pic['b'] if len(b) > 3 and b[2] == 1]
        on = [b for b in w if (b[0] in r) != (b[1] in r)]
        if len(on) == 2 and len(w) == 2: assert (on[0][3] == on[1][3]) == (kind == 'cis'), s
        else: continue
        seen[kind] = 1; ring.append([pic, kind])
print('rings', len(ring), sum(x[1] == 'cis' for x in ring))

# ---------- part 4: relationships ----------
G = {'H': '[H]', 'OH': 'O', 'CH3': 'C', 'C2H5': 'CC', 'C3H7': 'CCC', 'COOH': 'C(=O)O', 'CHO': 'C=O', 'CH2OH': 'CO', 'Br': 'Br', 'Cl': 'Cl', 'F': 'F', 'NH2': 'N'}
def fischer(top, rows, bot, tag='@@'):
    s = ''
    n = len(rows)
    def cen(i, first):
        l, r = rows[i]; dn = cen(i+1, False) if i + 1 < n else G[bot]
        return f'[C{tag}]' + (f'({G[top]})' if first else '') + f'({G[r]})({dn})' + G[l].join('()') if True else ''
    return cen(0, True)
def cip(s, n):
    p = Chem.SmilesParserParams(); p.removeHs = False; m = Chem.MolFromSmiles(s, p); rdCIPLabeler.AssignCIPLabels(m)
    return [a.GetProp('_CIPCode') if a.HasProp('_CIPCode') else '-' for a in m.GetAtoms() if a.GetSymbol() == 'C' and a.GetDegree() == 4 and '@' in a.GetSmarts()]
TAG = next(t for t in ('@', '@@') if cip(fischer('CHO', [('H', 'OH')], 'CH2OH', t), 1) == ['R'])  # D-glyceraldehyde is R
assert cip(fischer('COOH', [('OH', 'H')], 'CH3', TAG), 1) == ['S']       # L-lactic acid, also the class example
assert cip(fischer('CH3', [('OH', 'C2H5')], 'H', TAG), 1) == ['S']       # class example, H at the bottom
fs = lambda f: fischer(f[0], f[1], f[2], TAG)
mir = lambda s: can(s.replace('@@', '%').replace('@', '@@').replace('%', '@'))
def rel(a, b):
    a, b = can(a), can(b)
    if a == b: return 'same'
    if mir(a) == b: return 'enan'
    strip = lambda s: Chem.MolToSmiles(Chem.MolFromSmiles(s), isomericSmiles=False)
    return 'dia' if strip(a) == strip(b) else 'str'
fp = []; rs = []
sw = lambda r: (r[1], r[0])
TWO = [('CH3', [('H', 'Br'), ('H', 'OH')], 'CH3'), ('CH3', [('H', 'Br'), ('H', 'Br')], 'CH3'), ('CH3', [('H', 'Br'), ('H', 'Br')], 'C2H5'), ('CH3', [('H', 'Cl'), ('H', 'Cl')], 'CH3'), ('CH3', [('H', 'OH'), ('H', 'OH')], 'CH3'), ('COOH', [('H', 'OH'), ('H', 'OH')], 'COOH'), ('CHO', [('H', 'OH'), ('H', 'OH')], 'CH2OH'), ('COOH', [('H', 'NH2'), ('H', 'OH')], 'CH3'), ('CH3', [('H', 'Cl'), ('H', 'OH')], 'C2H5'), ('CH3', [('H', 'Cl'), ('H', 'Br')], 'CH3'), ('COOH', [('H', 'Br'), ('H', 'Cl')], 'CH3'), ('CH3', [('H', 'F'), ('H', 'Cl')], 'C2H5')]
for t, r, b in TWO:
    V = [(t, [r[0] if i else sw(r[0]), r[1] if j else sw(r[1])], b) for i in (0, 1) for j in (0, 1)]
    for x, y in itertools.permutations(V, 2):
        k = rel(fs(x), fs(y)); meso = mir(fs(x)) == can(fs(x)); fp.append([x, y, k, cip(fs(x), 2), cip(fs(y), 2), int(meso)])
ONE = [('CH3', 'H', 'OH', 'C2H5'), ('COOH', 'H', 'OH', 'CH3'), ('COOH', 'H', 'NH2', 'CH3'), ('CHO', 'H', 'OH', 'CH2OH'), ('CH3', 'H', 'Br', 'C2H5'), ('CH3', 'H', 'Cl', 'C3H7'), ('CH3', 'F', 'OH', 'C2H5'), ('CH3', 'Br', 'Cl', 'C3H7'), ('H', 'Br', 'Cl', 'F'), ('CH3', 'H', 'NH2', 'C2H5')]
for q in ONE:
    P = list(itertools.permutations(q)); base = q
    for p in P:
        x = (p[0], [(p[3], p[1])], p[2]); rs.append([x, cip(fs(x), 1)[0]])
        d = sum(u != v for u, v in zip(p, base)); y = (base[0], [(base[3], base[1])], base[2])
        if d in (2, 3) : fp.append([y, x, rel(fs(y), fs(x)), cip(fs(y), 1), cip(fs(x), 1), 0])
print('fischer pairs', len(fp), {k: sum(1 for x in fp if x[2] == k) for k in ('enan', 'dia', 'same')}, 'R/S', len(rs), sum(x[1] == 'R' for x in rs))
wp = []; rw = []
for s, H in [('CCC(C)O', 1), ('CCC(C)Br', 1), ('CC(O)C(=O)O', 1), ('CC(N)C(=O)O', 1), ('CCC(C)N', 1), ('FC(Cl)Br', 1), ('OCC(O)C=O', 1), ('CC(O)C(C)Cl', 0), ('CC(Br)C(C)Br', 0), ('CCC(Br)C(C)Br', 0), ('CC(O)C(C)O', 0), ('CC(O)C(N)C(=O)O', 0), ('CC1CCCCC1O', 0), ('CC1CCCC1C', 0), ('CC1CCCCC1C', 0), ('CC1CCC1Cl', 0), ('CC=CC', 0), ('CC=CCC', 0), ('ClC=CCl', 0), ('CCC(C)(Cl)Br', 0), ('CC(C)Cc1ccc(C(C)C(=O)O)cc1', 1)]:
    base = Chem.MolFromSmiles(s); I = [x for x in EnumerateStereoisomers(base, options=StereoEnumerationOptions(unique=False))]; ref = None; pics = []; ene = '=C' in s and 'O' not in s and '1' not in s
    for x in I:
        Chem.AssignStereochemistry(x, cleanIt=True, force=True); p, raw = draw(x, None if ene else ref, bool(H)); ref = ref or raw; rdCIPLabeler.AssignCIPLabels(x)
        lab = [a.GetProp('_CIPCode') for a in x.GetAtoms() if a.HasProp('_CIPCode')]; pics.append((x, p, lab))
        if len(lab) == 1 and not ene: rw.append([p, lab[0]])
    for (x, p, l), (y, q, m) in itertools.permutations(pics, 2):
        k = rel(Chem.MolToSmiles(x), Chem.MolToSmiles(y)); wp.append([p, q, k, l if not ene else [], m if not ene else [], int(ene) * 2 or int('1' in s and 'c1' not in s) * 3 or int(k == 'same')])
print('wedge pairs', len(wp), {k: sum(1 for x in wp if x[2] == k) for k in ('enan', 'dia', 'same')}, 'R/S wedge', len(rw))
# ---------- extra: E/Z ----------
# own implementation of the priority rule, compared with RDKit's label on every drawing
def tree(m, k, prev):
    kids = []
    for b in m.GetAtomWithIdx(k).GetBonds():
        x = b.GetOtherAtomIdx(k); o = int(b.GetBondTypeAsDouble()); z = m.GetAtomWithIdx(x).GetAtomicNum()
        if x != prev: kids.append(tree(m, x, k))
        kids += [(z, [])] * (o - 1)
    kids += [(1, [])] * m.GetAtomWithIdx(k).GetTotalNumHs(); return (m.GetAtomWithIdx(k).GetAtomicNum(), kids)
def order(a, b):
    """1 when group a outranks b, -1 when b does, 0 for a tie; spheres are compared set by set"""
    A, B = [a], [b]
    for _ in range(8):
        if [x[0] for x in A] != [x[0] for x in B]: return 1 if [x[0] for x in A] > [x[0] for x in B] else -1
        srt = lambda t: sorted(t[1], key=lambda x: (x[0], sorted((y[0] for y in x[1]), reverse=True)), reverse=True)
        SA, SB = [srt(x) for x in A], [srt(x) for x in B]
        for p, q in zip(SA, SB):
            if [x[0] for x in p] != [x[0] for x in q]: return 1 if [x[0] for x in p] > [x[0] for x in q] else -1
        A, B = sum(SA, []), sum(SB, [])
    return 0
GN = {}
def gname(m, k, prev):
    fr = Chem.FragmentOnBonds(m, [m.GetBondBetweenAtoms(k, prev).GetIdx()], dummyLabels=[(0, 0)]); part = next(x for x in Chem.GetMolFrags(fr) if k in x)
    c = can(Chem.MolFragmentToSmiles(fr, part, isomericSmiles=False)); return GN[c]
for g, t in {'C': 'CH3', 'CC': 'C2H5', 'CCC': 'CH2CH2CH3', 'C(C)C': 'CH(CH3)2', 'C(C)(C)C': 'C(CH3)3', 'C=C': 'CH=CH2', 'CO': 'CH2OH', 'CCl': 'CH2Cl', 'CBr': 'CH2Br', 'C=O': 'CHO', 'C(=O)O': 'COOH', 'C(C)=O': 'COCH3', 'O': 'OH', 'OC': 'OCH3', 'N': 'NH2', 'F': 'F', 'Cl': 'Cl', 'Br': 'Br', 'I': 'I', 'C#N': 'CN'}.items(): GN[can('*' + g)] = t
def layout(x, b, pic):
    """names at [upper left, lower left, upper right, lower right] once the C=C of the drawing is turned level, and the winner on each side"""
    P = lambda i: (pic['a'][i][1], pic['a'][i][2]); i, j = b.GetBeginAtomIdx(), b.GetEndAtomIdx()
    if P(i)[0] > P(j)[0]: i, j = j, i
    (ax, ay), (bx, by) = P(i), P(j); lay = []; win = []
    for e, o in ((i, j), (j, i)):
        g = [n.GetIdx() for n in x.GetAtomWithIdx(e).GetNeighbors() if n.GetIdx() != o]
        up = {k: (bx-ax)*(P(k)[1]-ay) - (by-ay)*(P(k)[0]-ax) < 0 for k in g}
        if len(g) == 2: assert up[g[0]] != up[g[1]]; g.sort(key=lambda k: not up[k]); n = [gname(x, k, e) for k in g]; r = order(tree(x, g[0], e), tree(x, g[1], e))
        elif g: u = up[g[0]]; t = gname(x, g[0], e); n = [t, 'H'] if u else ['H', t]; r = 1 if u else -1
        else: n = ['H', 'H']; r = 0
        lay += n; win.append(None if r == 0 else (0 if r > 0 else 1))
    return lay, win
ez = []
for s in '''FC(Cl)=C(Br)I|FC(Cl)=CBr|FC(Br)=CCl|CCC(Br)=C(Cl)I|CC=C(C)Br|CC=C(C)Cl|CC(Cl)=C(C)Br|CC(Br)=CCl|CC=C(C)CC|CC=C(C)O|CC=C(C)C(=O)O|CC=C(C)C=O|CC=C(C)CO|CCCC=C(C)CO|CCC(C)=C(C)Cl|CCC(C)=CCl|CCC(C)=CBr|CC(C)C(C)=CC|CC=C(CC)C(C)C|C=CC(=CC)C(C)(C)C|OCC(C)=CBr|OCC(C)=CCl|O=CC(C)=CCl|CC(CCl)=CC|CC(CBr)=CCC|CC(CO)=C(C)Cl|CC=C(C)CCC|CCC=C(C)Br|CC=C(Br)CC|CC=C(F)Cl|CC(F)=C(C)Cl|CC(O)=C(C)Br|CC(N)=CCl|CC(I)=CC|ClC=C(Br)C|OC(=O)C(Cl)=CC|CC=C(CO)C=O|CC=C(CO)CC|CC=CC|CCC=CC'''.split('|'):
    for x in EnumerateStereoisomers(Chem.MolFromSmiles(s)):
        rdCIPLabeler.AssignCIPLabels(x); bs = [b for b in x.GetBonds() if b.HasProp('_CIPCode')]; assert len(bs) == 1, s
        b = bs[0]; pic, _ = draw(x); hi = []; say = []
        for e, o in ((b.GetBeginAtomIdx(), b.GetEndAtomIdx()), (b.GetEndAtomIdx(), b.GetBeginAtomIdx())):
            g = [n.GetIdx() for n in x.GetAtomWithIdx(e).GetNeighbors() if n.GetIdx() != o]
            if len(g) == 1: hi.append(g[0]); say.append([gname(x, g[0], e), 'H'])
            else:
                r = order(tree(x, g[0], e), tree(x, g[1], e)); assert r, s
                if r < 0: g.reverse()
                hi.append(g[0]); say.append([gname(x, k, e) for k in g])
        P = lambda i: (pic['a'][i][1], pic['a'][i][2]); i, j = b.GetBeginAtomIdx(), b.GetEndAtomIdx(); (ax, ay), (bx, by) = P(i), P(j)
        sd = [(bx-ax)*(P(h)[1]-ay) - (by-ay)*(P(h)[0]-ax) for h in hi]; mine = 'Z' if sd[0] * sd[1] > 0 else 'E'
        assert mine == b.GetProp('_CIPCode'), (s, mine, b.GetProp('_CIPCode'))
        ez.append([pic, mine, hi, say, *layout(x, b, pic)])
print('E/Z drawings', len(ez), sum(x[1] == 'E' for x in ez), 'E')
# ---------- cis/trans and E/Z on one drawing ----------
def both(s):
    """[[drawing, layout, winners, 'E' / 'Z' / None], ...] for every form of an alkene"""
    o = []
    for x in EnumerateStereoisomers(Chem.MolFromSmiles(s)):
        rdCIPLabeler.AssignCIPLabels(x); bs = [b for b in x.GetBonds() if b.HasProp('_CIPCode')]
        b = bs[0] if bs else next(b for b in x.GetBonds() if b.GetBondTypeAsDouble() == 2 and all(a.GetSymbol() == 'C' for a in (b.GetBeginAtom(), b.GetEndAtom())))
        pic, _ = draw(x); lay, win = layout(x, b, pic); lab = b.GetProp('_CIPCode') if bs else None
        if lab: assert (win[0] == win[1]) == (lab == 'Z'), (s, lay, win, lab)
        else: assert None in win, s
        o.append([pic, lay, win, lab])
    return o
CARB = lambda t: t[0] == 'C' and t != 'Cl'
en = []
for s in '''CC=CC|CC=CCC|CCC=CCC|CC=CCCC|CC=CC(C)C|CCC=CC(C)C|CC=CC(C)(C)C|CC=CC=C|CC=CCO|CC=CC(=O)O|CC=CC=O|ClC=CCl|BrC=CBr|FC=CF|ClC=CBr|CC=CCl|CC=CBr|OC(=O)C=CC(=O)O|OCC=CCO|CC=C(C)Br|CC=C(C)Cl|CC(Cl)=C(C)Br|CC(Cl)=C(C)Cl|CC(Br)=C(C)Br|CC(F)=C(C)Cl|CC(I)=CC|CCC(Br)=CCC|CC(Cl)=CCl|CC(Br)=CBr|FC(Cl)=CCl|FC(Br)=C(F)Cl|ClC(Br)=CCl|FC(Cl)=C(Br)I|FC(Cl)=CBr|FC(Br)=CCl|FC(Cl)=C(Br)C|CC(Br)=CCl|CC(Cl)=CBr|CC(F)=CCl|CC(I)=CCl|CC(F)=C(Cl)Br|CCC(F)=C(Cl)Br|CC(Cl)=C(F)Br|CC(=C(Cl)F)C(C)C|CCC(C)=C(Cl)Br|CCC(C)=C(F)Cl|OCC(C)=C(Cl)Br|CC=C(Cl)Br|CC=C(F)I|CCC=C(F)Br|CC(C)C=C(Cl)F|C=CC=C(Br)Cl'''.split('|'):
    f = both(s); assert len(f) == 2, s; L = f[0][1]; sh = sorted(set(L[:2]) & set(L[2:]))
    # leave out compounds where the "same group" rule and the main-chain rule could give different names
    cc = [sum(CARB(t) for t in L[:2]), sum(CARB(t) for t in L[2:])]
    assert (sh and max(cc) <= 1) or (not sh and min(cc) == 0), (s, L)
    en.append([f, bool(sh)])
no = [both(s) for s in 'CC=C(C)C C=CCC C=CC C=C(C)CC CC(C)=C(C)C CCC=C(C)C C=CC(C)C ClC(Cl)=CC CC(Br)=C(Cl)Cl C=CCl C=C(Cl)Br FC(F)=CBr CCC(CC)=CC CC=C(Br)Br C=CC(=O)O CC(C)=C(Cl)Br'.split()]
assert all(len(x) == 1 for x in no)
print('structures for cis/trans + E/Z', len(en), 'of them with a shared group', sum(x[1] for x in en), '| no isomers', len(no))
for x in p3:
    if x[2] == 'ene': x.append([f[1] for f in both(next(l.split('|')[1] for l in P3 if l.split('|')[0] == x[0]))])
# which of two groups ranks higher: own rule against RDKit, read from the label of A/C(B)=C(Cl)/F
GS = ['I', 'Br', 'Cl', 'F', 'O', 'OC', 'N', 'C', 'CC', 'C(C)C', 'C(C)(C)C', 'C=C', 'CO', 'CCl', 'CBr', 'C=O', 'C(=O)O', 'C(C)=O', 'C#N']
def beats(a, b):
    m = Chem.MolFromSmiles('*(%s)%s' % (a, b)); n = [x.GetIdx() for x in m.GetAtomWithIdx(0).GetNeighbors()]; r = order(tree(m, n[0], 0), tree(m, n[1], 0))
    q = Chem.MolFromSmiles(f'Cl/C(F)=C(/{a}){b}'); rdCIPLabeler.AssignCIPLabels(q)
    lab = [x.GetProp('_CIPCode') for x in q.GetBonds() if x.HasProp('_CIPCode')][0]; assert (lab == 'E') == (r > 0), (a, b, lab, r); return r > 0
pri = []
for a, b in itertools.combinations(GS, 2):
    w = (a, b) if beats(a, b) else (b, a); pri.append([GN[can('*' + w[0])], GN[can('*' + w[1])]])
print('priority pairs', len(pri))
# pool the drawings so nothing is stored twice
pool = []; idx = {}
def ref_(p):
    k = json.dumps(p); 
    if k not in idx: idx[k] = len(pool); pool.append(p)
    return idx[k]
out = dict(p1=p1, p2=[dict(m=ref_(x['m']), k=x['k'], g=x['g'], r=x['r']) for x in p2], p3=p3, ring=[[ref_(a), b] for a, b in ring], alk=[[ref_(a), b] for a, b in alk], fp=fp, wp=[[ref_(a), ref_(b), *c] for a, b, *c in wp], ez=[[ref_(x[0]), *x[1:]] for x in ez], pri=pri, en=[[[[ref_(f[0]), *f[1:]] for f in x], int(c)] for x, c in en], no=[[ref_(x[0][0]), *x[0][1:]] for x in no], rs=rs, rw=[[ref_(a), b] for a, b in rw], pool=pool)
fn = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'data', 'iso.json'); json.dump(out, open(fn, 'w'), ensure_ascii=False, separators=(',', ':')); print('bytes', os.path.getsize(fn), 'drawings', len(pool))
