"""Et Aeterna supplement. Run without arguments to verify offline."""
from pathlib import Path
import hashlib,sys,os
import numpy as np
from qiskit import qasm3,transpile
from qiskit.quantum_info import Statevector
root=Path(__file__).resolve().parent
src=(root/'Et-Aeterna.qasm').read_text()
msg='\n'.join(s[3:] for s in src.splitlines() if s.startswith('// '))
digest=hashlib.sha256(msg.encode()).digest()
years=(1373,1698,2026)
digits=list(map(int,''.join(map(str,years))))
assert (years[1]-years[0],years[2]-years[1])==(325,328)
assert list(range(1378,2027,5))[-1]==2023
# A chain of CZ links all addresses and witness. Two digest bytes per digit wire.
g=['h q;']+[f'rz({d}*pi/10) q[{i}];' for i,d in enumerate(digits)]
g+=['rz(325*pi/653) q[12];']
g+=[f'cz q[{i}], q[{i+1}];' for i in range(12)]
g+=[f'rz({int.from_bytes(digest[i:i+2],"big")}*pi/32768) q[{i//2}];' for i in range(0,24,2)]
g+=['ry(328*pi/653) q[12];','h q;','result = measure q;']
body=src.split('bit[13] result;')[0]+'bit[13] result;\n'+'\n'.join(g)+'\n'
if sys.argv[1:]==['--build']:
 (root/'Et-Aeterna.qasm').write_text(body)
else: assert src==body
qc=qasm3.loads(body)
v=Statevector.from_instruction(qc.remove_final_measurements(inplace=False)).data
# Independent NumPy calculation in little-endian order
a=np.ones(8192,complex)/np.sqrt(8192)
j=np.arange(8192)
def rotate(n):
 c,s=np.cos(n*np.pi/1306),np.sin(n*np.pi/1306)
 return (np.array([[c,-s],[s,c]])@a.reshape(2,-1)).ravel()
a*=np.exp(1j*np.pi*325/653*((j>>12)-.5))
for i,d in enumerate(digits):
 b=(j>>i)&1
 a*=np.exp(1j*np.pi*(b-.5)*(d/10+int.from_bytes(digest[2*i:2*i+2],'big')/32768))
 a*=1-2*b*((j>>(i+1))&1)
a=rotate(328)
for i in range(13):
 t=a.reshape(-1,2,2**i)
 t[:]=np.stack((t[:,0]+t[:,1],t[:,0]-t[:,1]),axis=1)/np.sqrt(2)
err=float(np.max(abs(a-v)))
assert err<1e-12 and abs(np.vdot(v,v)-1)<1e-12
print('ideal max amplitude error',err,'witness P(0)',sum(abs(v[:4096])**2),'sha256',hashlib.sha256(body.encode()).hexdigest(),flush=True)
if sys.argv[1:]==['--submit']:
 from qiskit_ibm_runtime import QiskitRuntimeService,SamplerV2
 token=os.getenv('IBM_CLOUD_API_KEY') or os.getenv('IBM_QUANTUM_TOKEN')
 if not token: sys.exit('Missing IBM credential')
 service=QiskitRuntimeService(channel='ibm_quantum_platform',token=token,instance=os.getenv('IBM_QUANTUM_INSTANCE') or None)
 backend=service.backend('ibm_kingston')
 isa=transpile(qc,backend=backend,optimization_level=2,seed_transpiler=1373)
 job=SamplerV2(mode=backend).run([isa],shots=8192)
 print('IBM job ID',job.job_id(),flush=True)
