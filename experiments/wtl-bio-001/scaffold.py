"""WTL-BIO-001: synthetic associative scaffold; not biological simulation.
Run: python experiments/wtl-bio-001/scaffold.py
"""
import random
import json
import statistics

def trial(seed, plastic):
    rng = random.Random(seed)
    n = 24
    # Two spatial/temporal patterns, represented by ordered cell activations.
    patterns = [list(range(8)), list(range(8,16))]
    weights = [[0.0]*n for _ in range(n)]
    def predict(cue):
        scores = [sum(weights[i][j] for i in cue) for j in (22,23)]
        return int(scores[1] > scores[0]) if scores[0] != scores[1] else rng.randrange(2)
    def measure():
        outcomes = []
        for label, pattern in enumerate(patterns):
            for _ in range(50):
                cue = sorted(rng.sample(pattern, 4))
                outcomes.append(predict(cue)==label)
        return sum(outcomes)/len(outcomes)
    before = measure()
    for _ in range(100):
        label = rng.randrange(2)
        cue = patterns[label]
        if plastic:
            for row in weights:
                for j in range(n):
                    row[j] *= .99
            for i in cue:
                weights[i][22+label] = min(1., weights[i][22+label]+.1)
            for i,j in zip(cue,cue[1:]):
                weights[i][j] = min(1., weights[i][j]+.1)
    return {"before":before,"after":measure(),"edges":sum(w>0 for row in weights for w in row)}

def main():
    results = {name:[trial(s, enabled) for s in range(30)] for name,enabled in [('fixed',False),('plastic',True)]}
    print(json.dumps({name:{k:statistics.mean(r[k] for r in rows) for k in rows[0]} for name,rows in results.items()},indent=2))
if __name__ == '__main__':
    main()
