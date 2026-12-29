#!/usr/bin/env python3
"""Beach fitting experiment: public simulated table, not ocean observations.
Fit on days 1–120; validation 121–180; final evaluation 181–365.
Predeclared models: mean, one-moon linear fit, midpoint phase envelope,
and linear calibration of that envelope. No test-derived parameters.
Usage: python beach_fit.py Brians-Tides.csv
"""
import csv, sys, math, json, hashlib
from statistics import mean
from pathlib import Path

path = Path(sys.argv[1])
raw = path.read_bytes()
with path.open(newline="", encoding="utf-8") as f:
    rows = [(int(r["Model day"]), float(r["1 moon(s) range cm"]),
             float(r["2 moon(s) range cm"])) for r in csv.DictReader(f)]
assert [r[0] for r in rows] == list(range(1,366))
assert all(math.isfinite(a) and math.isfinite(b) and a>=0 and b>=0 for _,a,b in rows)
train, val, test = rows[:120], rows[120:180], rows[180:]
def A(m,d):
    return .75*m*(6371/d)**3*6371e5
L, S, P = A(.0123,384400), A(332946,149597870), 27.32166
Q = P / math.sqrt(8)
def envelope(day):
    t=day-.5
    phases=[4*math.pi*t*(1/365.256-1/p) for p in (P,Q)]
    return 2*math.hypot(S+L*sum(map(math.cos,phases)),
                        L*sum(map(math.sin,phases)))
def fit(feature):
    x=[feature(r) for r in train]
    y=[r[2] for r in train]
    mx,my=mean(x),mean(y)
    w=sum((a-mx)*(b-my) for a,b in zip(x,y))/sum((a-mx)**2 for a in x)
    intercept=my-w*mx
    return w,intercept
single=lambda r:r[1]
phase=lambda r:envelope(r[0])
w1,b1=fit(single)
w2,b2=fit(phase)
base=mean(r[2] for r in train)
models={"mean":lambda r:base,"single_moon":lambda r:w1*single(r)+b1,
        "phase_fixed":phase,"phase_calibrated":lambda r:w2*phase(r)+b2}
def scores(block):
    return {n:{"mae_cm":mean(abs(m(r)-r[2]) for r in block),
               "max_abs_error_cm":max(abs(m(r)-r[2]) for r in block)}
            for n,m in models.items()}
def example(day):
    r=rows[day-1]
    return {"day":day,"actual_cm":r[2],"predicted_cm":{n:m(r) for n,m in models.items()}}
# Fixed exact simulation is a source-integrity reference, not a learned model.
def simulator(day,n):
    h=[]
    for minute in range(1440):
        t=day-1+minute/1440
        f=lambda p: math.cos(4*math.pi*t*(1+1/365.256-1/p))
        h.append(L*(f(P)+(f(Q) if n==2 else 0))+S*math.cos(4*math.pi*t))
    return max(h)-min(h)
max_source_error=max(abs(simulator(d,n)-y) for d,x,z in rows for n,y in [(1,x),(2,z)])
assert max_source_error <= .00051, max_source_error
report={"dataset_sha256":hashlib.sha256(raw).hexdigest(),
        "rows":len(rows),"split":{"train":[1,120],"validation":[121,180],"final":[181,365]},
        "parameters":{"train_mean":base,"single_moon":{"weight":w1,"intercept":b1},
                      "phase_calibrated":{"weight":w2,"intercept":b2}},
        "source_integrity_max_cm":max_source_error,
        "validation":scores(val),"final":scores(test),"known_example":example(153)}
print(json.dumps(report,indent=2))
