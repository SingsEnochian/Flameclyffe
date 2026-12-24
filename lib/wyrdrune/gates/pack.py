from pathlib import Path as P
s=P('altar.html').read_text()
for f in ('gates.mjs','../runtime.mjs'):
 s=s.replace(next(x for x in s.splitlines() if x.startswith('import ') and f in x),P(f).read_text())
P('Quantum-Petition-Altar.html').write_text(s)
