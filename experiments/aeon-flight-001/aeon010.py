"""Finite classical bootstrap consistency experiment, not a physical time channel."""
from itertools import product
import json

def solve(forward, backward):
    return [(a,b) for a,b in product((0,1),repeat=2) if b==forward(a) and a==backward(b)]

def run():
    identity=lambda x:x
    flip=lambda x:1-x
    zero=lambda x:0
    one=lambda x:1
    cases={
        'identity_loop':(identity,identity,[(0,0),(1,1)]),
        'contradictory_loop':(identity,flip,[]),
        'double_inversion':(flip,flip,[(0,1),(1,0)]),
        'unique_zero':(identity,zero,[(0,0)]),
        'unique_one':(identity,one,[(1,1)]),
    }
    results={}
    for name,(f,g,expected) in cases.items():
        actual=solve(f,g)
        assert actual==expected,(name,actual,expected)
        results[name]={'solutions':actual,'count':len(actual),'pass':True}
    # Forward-only control: independent fair earlier bit, later freely assigned bit.
    # Conditioning on agreement changes the earlier marginal; intervention does not.
    rows=list(product((0,1),repeat=2))
    conditional={str(b):sum(a for a,c in rows if c==b and a==c)/sum(1 for a,c in rows if c==b and a==c) for b in (0,1)}
    intervention={str(b):sum(a for a,c in rows if c==b)/sum(1 for a,c in rows if c==b) for b in (0,1)}
    assert conditional=={'0':0.0,'1':1.0}
    assert intervention=={'0':0.5,'1':0.5}
    return {'experiment':'AEON-010','model':'finite classical constraints','cases':results,'forward_control':{'condition_on_agreement':conditional,'intervention':intervention},'physical_backward_channel_tested':False}

if __name__=='__main__': print(json.dumps(run(),indent=2))
