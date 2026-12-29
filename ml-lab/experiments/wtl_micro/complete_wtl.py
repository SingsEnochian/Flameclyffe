#!/usr/bin/env python3
"""Load only trained numeric weights (no pickle) and complete a WTL prefix.
Usage: python complete_wtl.py MODEL_DIR 'mobius { perceive ... } compress { ... }'
Experimental only. Always validate any generated source with WTL before use.
"""
import sys, json
from pathlib import Path
import numpy as np
p=Path(sys.argv[1]); vocab=json.loads((p/"vocab.json").read_text())
ids={t:i for i,t in enumerate(vocab)}
prefix=sys.argv[2]
unknown=set(prefix.split())-set(ids)
if unknown: raise SystemExit("Unknown vocabulary: "+", ".join(sorted(unknown)))
with np.load(p/"weights.npz",allow_pickle=False) as z:
    E,W,b,U,c=(z[k].copy() for k in ["E","W","b","U","c"])
context=W.shape[0]//E.shape[1]
seq=[ids["<bos>"]]+[ids[t] for t in prefix.split()]
generated=[]
for _ in range(40):
    history=seq[-context:];history=[ids["<pad>"]]*(context-len(history))+history
    h=np.tanh(E[history].reshape(-1)@W+b)
    t=int((h@U+c).argmax())
    if t==ids["<eos>"]:
        print(prefix+" "+" ".join(generated));break
    generated.append(vocab[t]);seq.append(t)
else:
    raise SystemExit("No EOS within generation limit; not a complete program.")
