"""Fixed paired context ablation; separate next-token selector, not a general LLM."""
import os
os.environ["OPENBLAS_NUM_THREADS"]="1"
import json, sys, re, hashlib
from pathlib import Path
import numpy as np
from world_window import observe,prefix,expected,finish
SEED=20261230
WINDOW=64
D=8
H=32
EPOCHS=40
BATCH=32
LR=.005
OUT=Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)
SPLITS={"train":range(1,121),"validation":range(121,181),"test":range(181,366)}
def norm(p):
    return ["<number>" if re.fullmatch(r"[0-9]+\.[0-9]+",t) else t for t in p.split()]
records={}
for split,days in SPLITS.items():
    rows=[]
    for day in days:
        obs=observe(day)
        group=[]
        for moons in (1,2):
            p=prefix(obs,moons);name,val=expected(obs,moons)
            group.append({"day":day,"moons":moons,"prefix":p,"target":name,
                      "expected":val,"reference":finish(p,name)})
        assert group[0]["prefix"].split()[-24:]==group[1]["prefix"].split()[-24:]
        assert norm(group[0]["prefix"])[-64:]!=norm(group[1]["prefix"])[-64:]
        rows.extend(group)
    records[split]=rows
V=sorted(set(t for r in records["train"] for t in norm(r["prefix"])))
vocab=["<pad>"]+V
ids={t:i for i,t in enumerate(vocab)}
def encode(p,visible):
    tail=[ids[t] for t in norm(p)[-visible:]]
    return [0]*(WINDOW-len(tail))+tail
def block(s,visible):
    r=records[s]
    return np.array([encode(x["prefix"],visible) for x in r]), np.array([x["moons"]-1 for x in r])
def train(visible):
    rng=np.random.default_rng(SEED)
    E=rng.normal(0,.08,(len(vocab),D)).astype('float32')
    W=rng.normal(0,1/np.sqrt(WINDOW*D),(WINDOW*D,H)).astype('float32')
    b=np.zeros(H,'float32');U=rng.normal(0,1/np.sqrt(H),(H,2)).astype('float32');c=np.zeros(2,'float32')
    params=[E,W,b,U,c]; m=[np.zeros_like(x) for x in params];v=[np.zeros_like(x) for x in params]
    initial=[x.copy() for x in params]
    def forward(x):
        emb=E[x].reshape(len(x),-1);h=np.tanh(emb@W+b);l=h@U+c
        l-=l.max(1,keepdims=True);p=np.exp(l);p/=p.sum(1,keepdims=True)
        return emb,h,p
    X,Y=block("train",visible);step=0
    for ep in range(EPOCHS):
        perm=rng.permutation(len(Y))
        for j in range(0,len(Y),BATCH):
            s=perm[j:j+BATCH];x,y=X[s],Y[s]
            emb,h,p=forward(x);p[np.arange(len(y)),y]-=1;p/=len(y)
            dh=(p@U.T)*(1-h*h);de=np.zeros_like(E);np.add.at(de,x,(dh@W.T).reshape(len(x),WINDOW,D))
            g=[de,emb.T@dh,dh.sum(0),h.T@p,p.sum(0)];step+=1
            for z in range(5):
                m[z]=.9*m[z]+.1*g[z];v[z]=.999*v[z]+.001*g[z]**2
                params[z]-=LR*(m[z]/(1-.9**step))/(np.sqrt(v[z]/(1-.999**step))+1e-8)
    result={}
    for s in ("validation","test"):
        x,y=block(s,visible);p=forward(x)[2];guess=p.argmax(1)
        result[s]={"accuracy":float(np.mean(guess==y)),"correct":int(sum(guess==y)),"total":len(y),
                   "loss":float(-np.log(np.maximum(p[np.arange(len(y)),y],1e-30)).mean())}
        if s=="test":
            for r,g in zip(records[s],guess):
                name=("tideone","tidetwo")[g];r[f"context{visible}"]=finish(r["prefix"],name)
    path=OUT/f"context{visible}.npz";np.savez_compressed(path,E=E,W=W,b=b,U=U,c=c)
    with np.load(path,allow_pickle=False) as z:
        assert all(np.array_equal(z[k],p) for k,p in zip(("E","W","b","U","c"),params))
    result.update(parameters=sum(x.size for x in params),updates=step,weight_deltas=[float(np.linalg.norm(x-y)) for x,y in zip(params,initial)],
                  weights_sha256=hashlib.sha256(path.read_bytes()).hexdigest())
    return result
report={"seed":SEED,"visible_tokens":[24,64],"epochs":EPOCHS,"world":"public simulated tide table","split_by_day":{k:[min(v),max(v)] for k,v in SPLITS.items()},
        "task":"next-token candidate among two known WTL identifiers; not full program generation"}
for visible in (24,64):report[str(visible)]=train(visible)
(OUT/"report.json").write_text(json.dumps(report,indent=2))
(OUT/"tests.json").write_text(json.dumps(records["test"],indent=2))
(OUT/"vocab.json").write_text(json.dumps(vocab))
print(json.dumps(report,indent=2))
