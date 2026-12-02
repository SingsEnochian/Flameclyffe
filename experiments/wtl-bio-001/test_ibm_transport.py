import base64
import io
import json
import pathlib
import subprocess
import unittest
import tempfile
import zipfile
import numpy as np
from unittest.mock import Mock, patch

from qiskit import qasm3, qpy
from qiskit.primitives import StatevectorSampler
import ibm_transport as transport
from ibm_quantum_schemas.common import CompressedTensorModel

ROOT = pathlib.Path(__file__).resolve().parents[2]


def embedded_request():
    code = "import {createEightfoldLoom} from './apps/wayglass/src/eightfold-loom.mjs'; console.log(JSON.stringify(createEightfoldLoom().prepare()))"
    return json.loads(subprocess.check_output(["node", "--input-type=module", "-e", code], cwd=ROOT, text=True))


class TransportTests(unittest.TestCase):
    def test_browser_archive_import_checks_circuit_equivalence_and_preserves_bit_order(self):
        request = {**embedded_request(), "mode": "import-composer", "shots": 128, "intentId": "loom-fixture", "backend": "fixture-qpu", "jobId": "fixture-provider-job"}
        # Official raw Executor schema, deliberately asymmetric bit order.
        array = np.array([[[False, False, True], [True, False, False]] * 64], dtype=bool)
        raw = {"schema_version": "v2.0", "data": [{"results": {"c": CompressedTensorModel.from_numpy(array).model_dump(mode="json")}, "metadata": {}}], "metadata": {"chunk_timing": []}, "passthrough_data": None, "semantic_role": None}
        info = {"id": request["jobId"], "backend": request["backend"], "status": "Completed", "tags": [request["intentId"]], "params": {"quantum_program": {"shots": 128, "circuits": {"data": [request["qasm"]]}}}}
        with tempfile.TemporaryDirectory() as directory:
            archive = pathlib.Path(directory) / "provider.zip"
            def save():
                with zipfile.ZipFile(archive, "w") as z:
                    z.writestr("job-" + request["jobId"] + "-info.json", json.dumps(info))
                    z.writestr("job-" + request["jobId"] + "-result.json", json.dumps(raw))
            save()
            result = transport.execute({**request, "archive": str(archive)}, lambda _: self.fail("import must not submit"))
            self.assertEqual(result["orderedShots"], ["100", "001"] * 64)
            self.assertTrue(result["transport"]["unitaryEquivalent"])
            info["params"]["quantum_program"]["circuits"]["data"][0] = request["qasm"].replace("ry(1.570796326795)", "ry(0)", 1)
            save()
            with self.assertRaisesRegex(ValueError, "differs from prepared"):
                transport.execute({**request, "archive": str(archive)}, lambda _: None)

    def test_mocked_provider_submission_and_job_recovery_use_one_original_job(self):
        request = {**embedded_request(), "mode": "submit", "shots": 128, "intentId": "loom-fixture", "backend": "fixture-qpu"}
        circuit = qasm3.loads(request["qasm"])
        backend = Mock()
        backend.name = request["backend"]
        backend.configuration.return_value.simulator = False
        backend.status.return_value.operational = True
        job = Mock()
        job.job_id.return_value = "fixture-provider-job"
        job.backend.return_value = backend
        job.tags = transport.tags_for(request)
        job.inputs = {"pubs": [(circuit,)]}
        job.result.return_value = StatevectorSampler(seed=7).run([circuit], shots=128).result()
        service = Mock()
        service.jobs.return_value = []
        service.backend.return_value = backend
        service.job.return_value = job
        events = []
        with patch.object(transport, "transpile", return_value=circuit), patch.object(transport, "SamplerV2") as sampler:
            sampler.return_value.run.return_value = job
            first = transport.execute(request, events.append, service)
            recovered = transport.execute({**request, "mode": "recover", "jobId": job.job_id()}, events.append, service)
            sampler.return_value.run.assert_called_once_with([circuit], shots=128)
            self.assertEqual(sampler.return_value.options.environment.job_tags, job.tags)
        self.assertEqual(events, [{"type": "job", "jobId": job.job_id()}])
        self.assertEqual(first["orderedShots"], recovered["orderedShots"])

    def test_embedded_qasm_and_real_ibm_local_sampler(self):
        request = {**embedded_request(), "mode": "local", "shots": 128}
        r = transport.execute(request, lambda _: self.fail("local submission event"))
        decoded = json.loads(json.dumps(r, cls=transport.EvidenceEncoder))
        self.assertEqual(decoded["source"], "local-control")
        self.assertEqual(len(decoded["orderedShots"]), 128)
        self.assertEqual(sum(decoded["counts"].values()), 128)
        tally = {x: decoded["orderedShots"].count(x) for x in set(decoded["orderedShots"])}
        self.assertEqual(tally, decoded["counts"])
        self.assertEqual(qpy.load(io.BytesIO(base64.b64decode(decoded["transport"]["isaQpyBase64"])))[0].num_clbits, 3)
        circuit = qasm3.loads(request["qasm"])
        self.assertEqual(circuit.count_ops()["ry"], 3)
        self.assertEqual(circuit.count_ops()["rz"], 3)

    def test_ambiguous_recovery_never_submits(self):
        request = {**embedded_request(), "mode": "recover", "shots": 128, "intentId": "loom-fixture", "backend": "fixture"}
        for matches in ([], [Mock(), Mock()]):
            service = Mock()
            service.jobs.return_value = matches
            with patch.object(transport, "SamplerV2") as sampler:
                with self.assertRaisesRegex(RuntimeError, "no resubmission"):
                    transport.execute(request, lambda _: None, service)
                sampler.assert_not_called()

    def test_duplicate_and_wrong_backend_never_submit(self):
        request = {**embedded_request(), "mode": "submit", "shots": 128, "intentId": "loom-fixture", "backend": "fixture"}
        service = Mock()
        service.jobs.return_value = [Mock()]
        with patch.object(transport, "SamplerV2") as sampler:
            with self.assertRaisesRegex(RuntimeError, "recover"):
                transport.execute(request, lambda _: None, service)
            sampler.assert_not_called()
        service.job.return_value.backend.return_value.name = "wrong-backend"
        with self.assertRaisesRegex(ValueError, "does not match"):
            transport.execute({**request, "mode": "recover", "jobId": "fixture-id"}, lambda _: None, service)

    def test_invalid_budget_and_missing_intent_fail_before_service(self):
        for change in ({"shots": 0}, {"shots": True}, {"intentId": None}):
            with self.assertRaises(ValueError):
                transport.execute({**embedded_request(), "mode": "submit", "shots": 128, "intentId": "loom-fixture", **change}, lambda _: None)


if __name__ == "__main__":
    unittest.main()
