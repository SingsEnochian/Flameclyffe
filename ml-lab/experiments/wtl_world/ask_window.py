"""Load the selected experimental checkpoint; observe public simulator state only."""
import argparse, json, re
from pathlib import Path
import numpy as np
from world_window import observe,prefix,finish,expected
p=argparse.ArgumentParser()
p.add_argument("day",type=int);p.add_argument("moons",type=int,choices=[1,2])
p.add_argument("--model-dir",type=Path,default=Path(__file__).with_name("out"))
p.add_argument("--context",type=int,choices=[24,64],default=64)
a=p.parse_args(); obs=observe(a.day); source=prefix(obs,a.moons)
vocab=json.loads((a.model_dir/"vocab.json").read_text());ids={t:i for i,t in enumerate(vocab)}
tokens=["<number>" if re.fullmatch(r"[0-9]+\.[0-9]+",t) else t for t in source.split()]
history=[ids[t] for t in tokens[-a.context:]]
history=[0]*(64-len(history))+history
with np.load(a.model_dir/f"context{a.context}.npz",allow_pickle=False) as z:
    logits=np.tanh(z["E"][history].reshape(-1)@z["W"]+z["b"])@z["U"]+z["c"]
name=("tideone","tidetwo")[np.argmax(logits)]
target,value=expected(obs,a.moons)
print(json.dumps({"observation":obs,"requested_moons":a.moons,"selected_binding":name,
                  "selection_correct":name==target,"source":finish(source,name),
                  "reference_range_cm":value,"execution":"not executed; check with WTL runtime"},indent=2))
