#!/usr/bin/env python3
"""WTL Micro-01: synthetic, review-only, CPU next-token language model.
Usage: python train_wtl_micro.py OUTPUT_DIR
Fixed protocol: split by ordered operand pair; vocabulary from grammar;
train-only counts and weights; 5 epochs, no validation-driven selection.
All programs generated here; zero private records, external models or APIs.
"""
import os
os.environ["OPENBLAS_NUM_THREADS"]="1"
os.environ["OMP_NUM_THREADS"]="1"
import sys, json, hashlib, math, random, time, platform
from pathlib import Path
from collections import Counter
import numpy as np

SEED=20261229
CONTEXT=24
D=8
H=64
EPOCHS=5
BATCH=256
LR=.003
OUT=Path(sys.argv[1]);OUT.mkdir(parents=True,exist_ok=True)
NAMES=[("x","y","z"),("mass","speed","energy"),("a","b","total")]
OPS=["+","-","*","/"]
pairs=[(a,b) for a in range(1,10) for b in range(1,10)]
random.Random(SEED).shuffle(pairs)
splits={"train":pairs[:54],"validation":pairs[54:67],"test":pairs[67:]}
data={}
for split,group in splits.items():
    corpus=[]
    for a,b in group:
        for x,y,z in NAMES:
            for op in OPS:
                for bump in (0,1):
                    prefix=f"mobius {{ perceive {{ let {x} = {a} ; let {y} = {b} ; }} compress {{ let {z} = {x} {op} {y} ;"
                    if bump: prefix+=f" set {z} = {z} + 1 ;"
                    prefix+=" }"
                    suffix=f" release {{ }} verify {{ }} integrate {{ }} choose {{ }} return {{ emit {z} ; }} transcend {{ }} }}"
                    expected={"+":a+b,"-":a-b,"*":a*b,"/":a/b}[op]+bump
                    corpus.append({"source":prefix+suffix,"prefix":prefix,"expected":expected,"pair":[a,b]})
    data[split]=corpus
assert sum(map(len,data.values()))==len({r["source"] for block in data.values() for r in block})
assert not (set(splits["train"]) & set(splits["test"]))
vocab=["<pad>","<bos>","<eos>"]+sorted(set(" ".join(r["source"] for r in data["train"]).split()))
ids={t:i for i,t in enumerate(vocab)}
V=len(vocab)
def tok(s):return [ids[t] for t in s.split()]
def examples(block):
    X,Y=[],[]
    for r in block:
        seq=[ids["<bos>"]]+tok(r["source"])+[ids["<eos>"]]
        for i in range(1,len(seq)):
            history=seq[max(0,i-CONTEXT):i]
            X.append([0]*(CONTEXT-len(history))+history)
            Y.append(seq[i])
    return np.array(X,np.int32),np.array(Y,np.int32)
X,Y=examples(data["train"])
# Non-neural baselines: Laplace-style additive smoothing, train only.
alpha=.1
uni=np.bincount(Y,minlength=V).astype(float)+alpha;uni/=uni.sum()
bi=np.full((V,V),alpha)
np.add.at(bi,(X[:,-1],Y),1)
bi/=bi.sum(axis=1,keepdims=True)
rng=np.random.default_rng(SEED)
P={"E":rng.normal(0,.08,(V,D)).astype(np.float32),
   "W":rng.normal(0,1/math.sqrt(CONTEXT*D),(CONTEXT*D,H)).astype(np.float32),
   "b":np.zeros(H,np.float32),
   "U":rng.normal(0,1/math.sqrt(H),(H,V)).astype(np.float32),
   "c":np.zeros(V,np.float32)}
initial={k:v.copy() for k,v in P.items()}
def forward(x):
    emb=P["E"][x].reshape(len(x),-1)
    h=np.tanh(emb@P["W"]+P["b"])
    l=h@P["U"]+P["c"];l-=l.max(axis=1,keepdims=True)
    probs=np.exp(l);probs/=probs.sum(axis=1,keepdims=True)
    return emb,h,probs
def neural(x):return forward(x)[2]
def score(p,y):
    loss=float(-np.log(np.maximum(p[np.arange(len(y)),y],1e-30)).mean())
    return {"loss_nats":loss,"perplexity":math.exp(loss),"accuracy":float((p.argmax(1)==y).mean()),"tokens":len(y)}
def eval_block(block):
    x,y=examples(block)
    return {"unigram":score(np.broadcast_to(uni,(len(y),V)),y),
            "bigram":score(bi[x[:,-1]],y),"neural":score(neural(x),y)}
before=eval_block(data["validation"])["neural"]
m={k:np.zeros_like(v) for k,v in P.items()};v={k:np.zeros_like(t) for k,t in P.items()}
step=0;start=time.perf_counter();history=[]
for epoch in range(EPOCHS):
    order=rng.permutation(len(Y))
    for j in range(0,len(order),BATCH):
        sel=order[j:j+BATCH];x,y=X[sel],Y[sel]
        emb,h,p=forward(x);p[np.arange(len(y)),y]-=1;p/=len(y)
        g={"U":h.T@p,"c":p.sum(0)}
        dh=(p@P["U"].T)*(1-h*h)
        g["W"]=emb.T@dh;g["b"]=dh.sum(0)
        de=(dh@P["W"].T).reshape(len(x),CONTEXT,D)
        g["E"]=np.zeros_like(P["E"]);np.add.at(g["E"],x,de)
        step+=1
        for k in P:
            m[k]=.9*m[k]+.1*g[k]; v[k]=.999*v[k]+.001*g[k]*g[k]
            P[k]-=LR*(m[k]/(1-.9**step))/(np.sqrt(v[k]/(1-.999**step))+1e-8)
    s=eval_block(data["validation"])["neural"];history.append(s)
    print(f"epoch {epoch+1}: validation perplexity {s['perplexity']:.3f}",flush=True)
elapsed=time.perf_counter()-start
# Evaluate final test block only after fixed epochs; all metrics teacher-forced.
metrics={k:eval_block(data[k]) for k in ("validation","test")}
def generate(prefix,predict):
    seq=[ids["<bos>"]]+tok(prefix)
    output=[]
    for _ in range(40):
        context=seq[-CONTEXT:]; context=[0]*(CONTEXT-len(context))+context
        p=predict(np.array([context],np.int32))[0]
        t=int(p.argmax())
        if t==ids["<eos>"]:break
        output.append(vocab[t]);seq.append(t)
    return prefix+" "+" ".join(output),t==ids["<eos>"]
# Fixed 48 evenly spaced holdout programs; chosen by index, not scores.
chosen=np.linspace(0,len(data["test"])-1,48,dtype=int)
samples=[]
for i in chosen:
    r=data["test"][i]
    for name,predict in [("bigram",lambda x:bi[x[:,-1]]),("neural",neural)]:
        source,ended=generate(r["prefix"],predict)
        samples.append({"model":name,"source":source,"expected":r["expected"],
                        "ended":bool(ended),"exact":source==r["source"]})
def dump(name,obj):
    p=OUT/name;p.write_text(json.dumps(obj,indent=2,sort_keys=True)+"\n",encoding="utf-8")
    return hashlib.sha256(p.read_bytes()).hexdigest()
corpus_hash=dump("corpus.json",data)
dump("completions.json",samples)
np.savez_compressed(OUT/"weights.npz",**P)
np.savez_compressed(OUT/"initial_weights.npz",**initial)
dump("vocab.json",vocab)
# Frozen numeric tensors and a second load confirm serialized weights work.
with np.load(OUT/"weights.npz",allow_pickle=False) as saved:
    assert all(np.array_equal(saved[k],P[k]) for k in P)
report={"seed":SEED,"framework":"NumPy "+np.__version__,"python":platform.python_version(),
        "machine":platform.machine(),"training_seconds":elapsed,"precision":"float32 weights",
        "parameters":sum(t.size for t in P.values()),"context":CONTEXT,"epochs":EPOCHS,"steps":step,
        "vocab_size":V,"train_tokens":len(Y),"corpus_counts":{k:len(v) for k,v in data.items()},
        "pair_counts":{k:len(v) for k,v in splits.items()},"corpus_sha256":corpus_hash,
        "weights_sha256":hashlib.sha256((OUT/"weights.npz").read_bytes()).hexdigest(),
        "initial_weights_sha256":hashlib.sha256((OUT/"initial_weights.npz").read_bytes()).hexdigest(),
        "weight_change_l2":{k:float(np.linalg.norm(P[k]-initial[k])) for k in P},
        "validation_before":before,"validation_epochs":history,"metrics":metrics,
        "checkpoint_reload":"passed","generation_exact":{n:sum(r["exact"] for r in samples if r["model"]==n) for n in ("bigram","neural")}}
dump("report.json",report)
print(json.dumps(report,indent=2))
