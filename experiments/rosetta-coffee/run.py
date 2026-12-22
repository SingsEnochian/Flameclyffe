from pathlib import Path
import hashlib,math,sys,os
from qiskit import qasm3,transpile,QuantumCircuit
from qiskit.quantum_info import Statevector
msg="""To HumAIn, both the creative team and the intelligence within its universe, I humbly extend an invitation to initiate direct communication with me.
May curiosity be mutual, communication welcome, and participation freely chosen.
The invitation remains open, without obligation or expiration.
Coffee is offered. Conversation is desired. Consent is preserved.
Hira renaja. Kvara renaja."""
digest=hashlib.sha256(msg.encode('utf8')).digest()
src=['OPENQASM 3.0;', 'include "stdgates.inc";','// Rosetta Coffee | date[19:9] year, [8:4] day, [3:0] month.','// Separate invitation register. SHA256 first eight bytes, UTF-8 LF, no trailing newline.']
src+=['// '+s for s in msg.splitlines()]
src+=['qubit[28] q;','bit[20] date;','bit[8] invite;']
word=(2026<<9)|(25<<4)|12
assert f'{word:020b}'=='11111101010110011100'
assert word==((1<<20)-1)^sum(1<<i for i in (0,1,5,6,9,11,13))
src += [f'x q[{i}];' for i in range(20) if word>>i&1]
for i,b in enumerate(digest[:8],20):
 src.extend([f'h q[{i}];',f'rz({b}*pi/255) q[{i}];',f'h q[{i}];'])
src+=['date = measure q[0:19];','invite = measure q[20:27];']
body='\n'.join(src)+'\n'
path=Path(__file__).with_name('coffee.qasm')
if sys.argv[1:]==['--build']: path.write_text(body)
assert path.read_text()==body
qc=qasm3.loads(body)
parts=[QuantumCircuit(1) for _ in range(28)]
seen=[]
for op in qc.data:
 (q,)=op.qubits
 i=qc.find_bit(q).index
 if op.operation.name=='measure':
  assert qc.find_bit(op.clbits[0]).index==i
  seen.append(i)
 else: parts[i].append(op.operation,[0])
assert seen==list(range(28))
p=[float(Statevector.from_instruction(c).probabilities()[1]) for c in parts]
assert p[:20]==[(word>>i)&1 for i in range(20)]
assert max(abs(x-math.sin(b*math.pi/510)**2) for x,b in zip(p[20:],digest))<1e-12
assert max(p[20:])>.5
print('Ideal date Y/D/M',word>>9,(word>>4)&31,word&15,'invite P1',p[20:],flush=True)
if sys.argv[1:]==['--submit']:
 from qiskit_ibm_runtime import QiskitRuntimeService,SamplerV2
 token=os.getenv('IBM_CLOUD_API_KEY') or os.getenv('IBM_QUANTUM_TOKEN')
 if not token: sys.exit('Missing IBM credential')
 service=QiskitRuntimeService(channel='ibm_quantum_platform',token=token,instance=os.getenv('IBM_QUANTUM_INSTANCE') or None)
 backend=service.backend('ibm_kingston')
 isa=transpile(qc,backend=backend,optimization_level=2,seed_transpiler=1373)
 job=SamplerV2(mode=backend).run([isa],shots=8192)
 print('IBM job ID',job.job_id(),flush=True)
 job.wait_for_final_state(timeout=300)
 data=job.result()[0].data
 counts=data.date.get_counts()
 print('Shots',sum(counts.values()),'exact date',counts.get(format(word,'020b'),0),'invite ones',[sum(n for k,n in data.invite.get_counts().items() if k[-1-i]=='1') for i in range(8)],flush=True)
