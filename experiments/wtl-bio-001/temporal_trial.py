"""Temporal reservoir benchmark; run directly with Python 3."""
import random
import json
from living_scaffold import Config, Scaffold

def examples(seed, n):
    rng = random.Random(seed)
    rows = []
    for i in range(n):
        label = i % 2
        prefix = [rng.randrange(2) for _ in range(8)]
        suffix = [0, 1, 0, 1] if label == 0 else [1, 0, 1, 0]
        rows.append((prefix + suffix, label))
    rng.shuffle(rows)
    return rows

def features(bits, seed, plastic, mode):
    if mode == "histogram":
        return [sum(bits), len(bits)-sum(bits)]
    if mode == "shuffled":
        bits = bits[:]
        random.Random(seed + 1000).shuffle(bits)
    net = Scaffold(Config(seed=seed), plastic)
    for bit in bits:
        net.tick([0, 1] if bit == 0 else [2, 3])
    # Read internal state, not the stimulus or label.
    return net.voltage[:] + [float(i in net.previous) for i in range(net.cfg.neurons)]

def evaluate(seed, plastic, mode):
    train = examples(seed+100, 200)
    test = examples(seed+200, 200)
    # Prefixes in held-out data must not occur in training.
    seen = {tuple(bits[:8]) for bits, _ in train}
    test = [(bits,y) for bits,y in test if tuple(bits[:8]) not in seen]
    groups = [[], []]
    for bits,y in train:
        groups[y].append(features(bits, seed, plastic, mode))
    means = [[sum(col)/len(group) for col in zip(*group)] for group in groups]
    def predict(x):
        distances = [sum((a-b)**2 for a,b in zip(x,m)) for m in means]
        return int(distances[1] < distances[0])
    correct = sum(predict(features(bits,seed,plastic,mode)) == y for bits,y in test)
    return {"seed":seed,"correct":correct,"held_out":len(test),"accuracy":correct/len(test) if test else None}

def main():
    results = {}
    for name,plastic,mode in [
        ("fixed",False,"ordered"),("plastic",True,"ordered"),
        ("shuffled",True,"shuffled"),("histogram",False,"histogram")]:
        results[name] = [evaluate(s,plastic,mode) for s in range(10)]
    print(json.dumps(results,indent=2))

if __name__ == "__main__":
    main()
