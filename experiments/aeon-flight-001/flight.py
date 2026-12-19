import json, hashlib, itertools, pathlib, sys
from fractions import Fraction as Q
from aeon010 import run

def solve(domains, constraints):
    return [dict(zip(domains, v)) for v in itertools.product(*domains.values()) if all(f(dict(zip(domains,v))) for f in constraints)]

HISTORY_LENGTH = 6
CHANGE_EDGE = 2

def enumerate_binary_histories():
    """Enumerate the complete 2**6 state space with the recovered CSP solver."""
    names = tuple(f"x{i}" for i in range(HISTORY_LENGTH))
    domains = {name: (0, 1) for name in names}
    return ["".join(str(row[name]) for name in names) for row in solve(domains, [])]

def solve_history(initial=None, final=None, fixed_positions=None):
    """Solve the finite reference model; only edge 2 -> 3 may change state."""
    for label, value in (("initial", initial), ("final", final)):
        if value is not None and (type(value) is not int or value not in (0, 1)):
            raise ValueError(f"{label} boundary must be 0, 1, or None")
    if fixed_positions is None:
        fixed_positions = {}
    if not isinstance(fixed_positions, dict):
        raise TypeError("fixed_positions must be a mapping of position to binary state")
    for position, value in fixed_positions.items():
        if type(position) is not int or position < 0 or position >= HISTORY_LENGTH:
            raise ValueError("fixed position must be an integer from 0 through 5")
        if type(value) is not int or value not in (0, 1):
            raise ValueError("fixed state must be 0 or 1")

    candidates = enumerate_binary_histories()
    histories = [
        history for history in candidates
        if all(history[index] == history[index + 1]
               for index in range(HISTORY_LENGTH - 1) if index != CHANGE_EDGE)
        and (initial is None or int(history[0]) == initial)
        and (final is None or int(history[-1]) == final)
        and all(int(history[index]) == value for index, value in fixed_positions.items())
    ]
    return {
        "status": "satisfiable" if histories else "unsatisfiable",
        "candidate_count": len(candidates),
        "histories": histories,
    }

def finite_history_reference():
    candidates = enumerate_binary_histories()
    valid = solve_history()["histories"]
    boundaries = []
    for initial in (0, 1):
        for final in (0, 1):
            result = solve_history(initial=initial, final=final)
            assert result["status"] == "satisfiable" and len(result["histories"]) == 1
            boundaries.append({"initial": initial, "final": final, "histories": result["histories"]})
    impossible = solve_history(initial=0, final=1, fixed_positions={3: 0})
    assert impossible["status"] == "unsatisfiable" and impossible["histories"] == []
    assert candidates == [f"{value:06b}" for value in range(64)]
    assert valid == ["000000", "000111", "111000", "111111"]
    return {
        "model": "classical finite binary histories",
        "history_length": HISTORY_LENGTH,
        "change_allowed_between_positions": [CHANGE_EDGE, CHANGE_EDGE + 1],
        "candidate_count": len(candidates),
        "all_binary_histories": candidates,
        "valid_histories": valid,
        "boundary_pairs": boundaries,
        "unconstrained_solution_count": len(valid),
        "unsatisfiable_probe": {
            "initial": 0,
            "final": 1,
            "fixed_positions": {"3": 0},
            **impossible,
        },
        "verification_class": "exact classical enumeration",
        "physical_inference": "not evaluated",
    }

def flight():
    stages={'bootstrap':run()}
    stages['finite_history_reference']=finite_history_reference()
    d={k:(0,1) for k in 'abc'}
    cs=[lambda s:s['a']==s['b'],lambda s:s['b']==s['c'],lambda s:s['a']!=s['c']]
    pairs=[len(solve(d,p)) for p in itertools.combinations(cs,2)]
    global_count=len(solve(d,cs)); assert pairs==[2,2,2] and global_count==0
    stages['global_consistency']={'constraints':['x = y','y = z','x != z'],'pair_counts':pairs,'global_count':global_count}
    # column stochastic map [[3/4,1/2],[1/4,1/2]]; exact stationary distribution
    p=(Q(2,3),Q(1,3)); step=lambda x:(Q(3,4)*x[0]+Q(1,2)*x[1],Q(1,4)*x[0]+Q(1,2)*x[1]); assert step(p)==p
    x=(Q(1),Q(0))
    for _ in range(20): x=step(x)
    assert max(abs(a-b) for a,b in zip(x,p))<Q(1,10**10)
    stages['fixed_point']={'stationary':[str(v) for v in p],'iterations':20,'max_error':float(max(abs(a-b) for a,b in zip(x,p)))}
    # Boundary selector: return every admissible history, never silently select one.
    histories=solve({'past':(0,1),'present':(0,1)},[lambda s:s['past']==s['present']]); assert len(histories)==2
    selected=[h for h in histories if h['present']==1]; assert len(selected)==1
    stages['boundary_selector']={'unconstrained':histories,'conditioned':selected,'selection_kind':'explicit terminal constraint, not causal intervention'}
    # Ideal Bell circuit H then CX: exact outcome probabilities, no physical backend.
    probs={'00':Q(1,2),'01':Q(0),'10':Q(0),'11':Q(1,2)}; assert sum(probs.values())==1
    stages['quantum_reference']={'bell_probabilities':{k:str(v) for k,v in probs.items()},'kind':'analytic reference only'}
    sources={f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in pathlib.Path(__file__).parent.glob('*.py')}
    return {'id':'AEON-FLIGHT-001','status':'passed','scope':'classical constraint and exact arithmetic tests','stages':stages,'source_sha256':sources,'physical_backward_channel_tested':False,'hardware_jobs':0}
if __name__=='__main__':
    output = json.dumps(flight(), indent=2, sort_keys=True) + "\n"
    if len(sys.argv) > 2:
        raise SystemExit("usage: python flight.py [receipt-output.json]")
    if len(sys.argv) == 2:
        receipt_path = pathlib.Path(sys.argv[1])
        receipt_path.parent.mkdir(parents=True, exist_ok=True)
        receipt_path.write_text(output, encoding="utf-8", newline="\n")
    print(output, end="")
