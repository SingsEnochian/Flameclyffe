import json, numpy as np, subprocess, csv, zipfile,sys
from qiskit import qasm3
from qiskit.quantum_info import Statevector
for k in 'XYZ':
 d=json.load(open(k+'.json'))
 p=Statevector.from_instruction(qasm3.loads(d['qasm']).remove_final_measurements(inplace=False)).probabilities()
 assert max(abs(p-d['p']))<1e-12
 print(k,max(abs(p-d['p'])))
if len(sys.argv)>1:
 z=zipfile.ZipFile(sys.argv[1])
 for f in z.namelist():
  if not ('-A0-' in f or '-A1-' in f or '-A2-' in f): continue
  q=qasm3.loads(z.read(f).decode()).remove_final_measurements(inplace=False)
  ops=[]
  for op in q.data:
   n=op.operation.name
   if n=='barrier':continue
   i=[q.find_bit(x).index for x in op.qubits]
   ops.append([{'cx':'x','cz':'p'}.get(n,n),i[-1],np.pi if n=='cz' else float((op.operation.params or [0])[0]),i[0] if len(i)==2 else None])
  p=np.array(json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {Register} from './gates.mjs'; console.log(JSON.stringify(new Register(9).run("+json.dumps(ops)+").probabilities()))"])))
  err=max(abs(p-Statevector.from_instruction(q).probabilities()))
  assert err<1e-12
  print(f,err)
  for prefix,tag in [('dcivqf','A0'),('dcivv','A1'),('dcivq0','A2'),('dcivs','A2')]:
   if '-'+tag+'-' in f:
    rows=[(int(b,2),int(c)) for j,b,c,_ in csv.reader(z.read('outcomes.csv').decode().splitlines()) if j.startswith(prefix)]
    assert sum(c for _,c in rows)==8192 and len(rows)==512
    print(prefix,sum(abs(p[i]-c/8192) for i,c in rows)/2)
