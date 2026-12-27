"""WTL v0.1 pure interpreter for the current JS-compiled AST.

This is a *second backend* for the existing wyrdrune.ir/v0.1 format, NOT a
WIR v0.2 compiler. It rejects bridges and host effects. No source parsing,
filesystem, subprocess, network, eval or provider dispatch occurs here.
"""
import json
import math
import sys
import unicodedata
from pathlib import Path

# -I isolates the interpreter from site/user paths; explicitly allow this
# pinned repository-local canonical codec, never caller-supplied modules.
sys.path.insert(0, str(Path(__file__).resolve().parent))
from canonical import digest

PHASES = ("perceive", "compress", "release", "verify", "integrate",
          "choose", "return", "transcend")
NAMES = ("Pa", "Veh", "Ged", "Gal", "Or", "Un", "Graph",
         "Tal", "Gon", "Na", "Ur", "Mals", "Ger", "Drux",
         "Pal", "Med", "Don", "Ceph", "Van", "Fam", "Gisg")
MANUSCRIPT_NOTE = ("Dee/Kelley Angelical alphabet (26 March 1583, Sloane MS 3188); "
                   "comparison: esotericarchives.com/dee/holy_table_lettering.pdf; variants documented")
VARIANTS = {14: ["Drun"], 21: ["Gisa"]}


def _bound(value, label, limit):
    if not isinstance(value, str):
        raise TypeError(label + " must be text")
    value = unicodedata.normalize("NFC", value).strip()
    length = len(value.encode("utf-16-le", "surrogatepass")) // 2
    if not value or length > limit or any(ord(c) < 32 or ord(c) == 127 for c in value):
        raise ValueError(label + " must be nonempty printable text of at most " +
                         str(limit) + " UTF-16 code units")
    return value


def _seal(record):
    return {**record, "recordHash": digest(record)}


def _enochian(text, source="author-supplied"):
    return _seal({
        "schema": "wyrdrune.ritual.enochian/v0.1",
        "kind": "inscription",
        "tradition": "Angelical/Enochian",
        "transcription": _bound(text, "inscription", 512),
        "sourceLabel": _bound(source, "source label", 160),
        "sourceStatus": "unverified-author-assertion",
        "translation": None,
        "glyphs": None,
        "effect": "none",
    })


def _letter(index):
    if (isinstance(index, bool) or not isinstance(index, (float, int))
            or not float(index).is_integer() or not 1 <= index <= 21):
        raise ValueError("angelicLetter index must be an integer from 1 to 21")
    index = int(index)
    return _seal({
        "schema": "wyrdrune.ritual.enochian-letter/v0.1",
        "kind": "letter-reference",
        "ordinal": index,
        "heptad": math.ceil(index / 7),
        "positionInHeptad": ((index - 1) % 7) + 1,
        "romanizedName": NAMES[index - 1],
        "variants": VARIANTS.get(index, []),
        "historicalNote": MANUSCRIPT_NOTE,
        "glyph": None,
        "glyphStatus": "awaiting-source-verified-mapping",
        "effect": "none",
    })


def _votive(name, dedication):
    return _seal({
        "schema": "wyrdrune.ritual.votive/v0.1",
        "kind": "votive-intention",
        "name": _bound(name, "votive name", 120),
        "dedication": _bound(dedication, "dedication", 512),
        "provenance": "author-declared",
        "effect": "none",
    })


UNKNOWN = {"wtl": "unknown"}


def _is_unknown(v):
    return isinstance(v, dict) and len(v) == 1 and v.get("wtl") == "unknown"


class HardStop(RuntimeError):
    """Ends execution outright (budget, denied capability, malformed IR), as in runtime.mjs."""


class Verdict(Exception):
    """A failed require: the cycle rolls back."""


def _kind(v):
    if isinstance(v, bool):
        return "truth"
    if isinstance(v, (int, float)):
        return "number"
    if isinstance(v, str):
        return "text"
    return None


def _ident(name):
    r"""Same rule as the JS compiler: [\p{L}_][\p{L}\p{N}_]*."""
    return (isinstance(name, str) and bool(name)
            and (name[0] == "_" or unicodedata.category(name[0]).startswith("L"))
            and all(c == "_" or unicodedata.category(c)[0] in "LN" for c in name[1:]))


def _carry_record(value, label):
    if not isinstance(value, dict):
        raise TypeError(label + " must be a record")
    if len(value) > 64:
        raise ValueError(label + " may bind at most 64 names")
    for name in value:
        if not _ident(name):
            raise TypeError(label + " has an invalid name " + str(name))
    digest(value)  # carried values must be WCE-1 canonical (finite, plain data)
    return dict(value)


def _shape(record):
    return sorted(record)


QUANTUM_TOLERANCE = 1e-12


def _finite_number(value):
    return _kind(value) == "number" and math.isfinite(value)


def _amplitude(value):
    if not isinstance(value, list) or len(value) != 2 or not all(map(_finite_number, value)):
        raise TypeError("Quantum amplitude requires two finite numbers")


def _norm(value):
    real, imaginary = value
    return real * real + imaginary * imaginary


def _state(value):
    if not isinstance(value, list):
        raise TypeError("Quantum state requires an amplitude list")
    if len(value) not in (2, 4, 8, 16):
        raise ValueError("Quantum dimension must be 2, 4, 8 or 16")
    for item in value:
        _amplitude(item)
    total = 0
    for item in value:
        total += _norm(item)
    if abs(total - 1) > QUANTUM_TOLERANCE:
        raise ValueError("Quantum state must have unit norm")
    return value


def _inner(left, right, conjugate):
    real = imaginary = 0
    for (a, b), (c, d) in zip(left, right):
        signed = -b if conjugate else b
        real += a * c - signed * d
        imaginary += a * d + signed * c
    return [real, imaginary]


def _check_matrix(matrix, size, diagnostic):
    if not isinstance(matrix, list) or len(matrix) != size:
        raise TypeError(diagnostic)
    for row in matrix:
        if not isinstance(row, list) or len(row) != size:
            raise TypeError(diagnostic)
        for item in row:
            _amplitude(item)


def _quantum_apply(vector, matrix):
    vector = _state(vector)
    _check_matrix(matrix, len(vector), "Quantum gate dimensions must match the state")
    for i, row in enumerate(matrix):
        for j in range(i, len(matrix)):
            real, imaginary = _inner(row, matrix[j], True)
            if not (abs(real - int(i == j)) <= QUANTUM_TOLERANCE
                    and abs(imaginary) <= QUANTUM_TOLERANCE):
                raise ValueError("Quantum gate must be unitary")
    return _state([_inner(row, vector, False) for row in matrix])


def _quantum_tensor(left, right):
    left, right = _state(left), _state(right)
    if len(left) * len(right) > 16:
        raise ValueError("Quantum tensor exceeds 16 amplitudes")
    return _state([[a * c - b * d, a * d + b * c]
                   for a, b in left for c, d in right])


def _quantum_probabilities(vector):
    return [_norm(item) for item in _state(vector)]


def _quantum_expectation(vector, observable):
    vector = _state(vector)
    _check_matrix(observable, len(vector), "Quantum observable dimensions must match the state")
    for i, row in enumerate(observable):
        for j in range(i, len(vector)):
            real, imaginary = row[j]
            other_real, other_imaginary = observable[j][i]
            if real != other_real or imaginary != -other_imaginary:
                raise ValueError("Quantum observable must be Hermitian")
    expectation, _ = _inner(vector, [_inner(row, vector, False) for row in observable], True)
    if not math.isfinite(expectation):
        raise ValueError("Quantum expectation must be finite")
    return expectation


def _quantum_probability(vector, index):
    vector = _state(vector)
    if not _finite_number(index) or not 0 <= index < len(vector) or index != int(index):
        raise ValueError("Quantum outcome index is outside the basis")
    return _norm(vector[int(index)])


def _author_text(value, limit):
    return (isinstance(value, str)
            and bool(value.strip("\t\n\v\f\r \u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005"
                                 "\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000\ufeff"))
            and len(value.encode("utf-16-le", "surrogatepass")) // 2 <= limit)


def _wonder(question, perspectives, evidence):
    def bounded_text(value):
        return _author_text(value, 2048)

    if (not bounded_text(question) or not isinstance(perspectives, list)
            or not 1 <= len(perspectives) <= 16 or not all(map(bounded_text, perspectives))
            or not isinstance(evidence, list) or len(evidence) > 16):
        raise TypeError("Wonder requires a question, perspectives and a list of evidence")
    return {"schema": "wyrdrune.wonder/v0.1", "status": "open", "question": question,
            "perspectives": perspectives, "evidence": evidence}


def _prose(title, paragraphs):
    if (not _author_text(title, 180) or not isinstance(paragraphs, list)
            or not 1 <= len(paragraphs) <= 32
            or not all(_author_text(text, 4000) for text in paragraphs)):
        raise TypeError("Prose requires a title and 1 to 32 nonempty paragraphs")
    return {"schema": "wyrdrune.prose/v0.1", "title": title, "paragraphs": paragraphs,
            "text": "\n\n".join(paragraphs)}


def _utterance(kind, voice, text):
    if (kind not in ("invocation", "offering", "response", "witness", "return")
            or not _author_text(voice, 180) or not _author_text(text, 4000)):
        raise TypeError("Ritual utterance requires a cue, attributed voice and authored text")
    return {"kind": kind, "voice": voice, "text": text}


def _silence(milliseconds):
    if (not _finite_number(milliseconds) or not 1 <= milliseconds <= 60000
            or milliseconds != int(milliseconds)):
        raise ValueError("Ritual silence requires 1 to 60000 whole milliseconds")
    return {"kind": "silence", "milliseconds": milliseconds}


def _ritual(title, cues):
    if not _author_text(title, 180) or not isinstance(cues, list) or not 1 <= len(cues) <= 32:
        raise TypeError("Ritual requires a title and 1 to 32 cues")
    score = []
    for cue in cues:
        cue = cue if isinstance(cue, dict) else {}
        kind = cue.get("kind")
        score.append(_silence(cue.get("milliseconds")) if kind == "silence"
                     else _utterance(kind, cue.get("voice"), cue.get("text")))
    return {"schema": "wyrdrune.ritual-score/v0.1", "title": title, "cues": score, "autoplay": False}


PURE_OPERATIONS = {
    "prose": (2, _prose), "utterance": (3, _utterance),
    "silence": (1, _silence), "ritual": (2, _ritual),

    "quantumApply": (2, _quantum_apply), "quantumTensor": (2, _quantum_tensor),
    "quantumProbabilities": (1, _quantum_probabilities),
    "quantumExpectation": (2, _quantum_expectation),
    "quantumProbability": (2, _quantum_probability), "wonder": (3, _wonder),
}


class Execution:
    def __init__(self, ir, max_operations, seeds=None):
        if not isinstance(ir, dict) or ir.get("schema") != "wyrdrune.ir/v0.1":
            raise TypeError("Invalid WTL IR")
        if (isinstance(max_operations, bool) or not isinstance(max_operations, int)
                or not 1 <= max_operations <= 100000):
            raise ValueError("Invalid operation limit")
        self.ir = ir
        self.operators = {operator["name"]: operator for operator in ir.get("operators", [])}
        self.max_operations = max_operations
        self.operations = 0
        self.environment = {}
        self.scope = self.environment
        self.output = []
        self.receipts = []
        # The carry register: seeds in, each scoped unit's carry out (see wyrdrune.cjs).
        units = ir.get("units") if isinstance(ir.get("units"), list) else []
        self.continuing = seeds is not None or any(
            isinstance(u, dict) and u.get("scope") == "carried" for u in units)
        self.register = {} if seeds is None else _carry_record(seeds, "seeds")
        self.seeds_digest = digest(self.register) if self.continuing else None
        self.crossings = []

    def tick(self):
        self.operations += 1
        if self.operations > self.max_operations:
            error = HardStop("WTL operation budget exceeded")
            error.code = "WTL_OPERATION_BUDGET"
            raise error

    @staticmethod
    def _truth(v, what):
        if v is True or v is False or _is_unknown(v):
            return v
        raise TypeError(what + " requires a truth value")

    def expression(self, node, locals_=None, depth=0):
        self.tick()
        if not isinstance(node, dict):
            raise TypeError("Invalid WTL expression")
        kind = node.get("k")
        if kind == "literal":
            value = node["v"]
            return float(value) if isinstance(value, (int, float)) and not isinstance(value, bool) else value
        if kind == "unknown":
            return dict(UNKNOWN)
        if kind == "list":
            return [self.expression(item, locals_, depth) for item in node["items"]]
        if kind == "record":
            record = {}
            for field in node["fields"]:
                key = field["key"]
                if key in record:
                    raise TypeError("Duplicate WTL record field " + key)
                record[key] = self.expression(field["value"], locals_, depth)
            return record
        if kind == "conditional":
            condition = self._truth(self.expression(node["condition"], locals_, depth), "if")
            if _is_unknown(condition):
                return dict(UNKNOWN)
            return self.expression(node["yes"] if condition else node["no"], locals_, depth)
        if kind == "when":
            condition = self._truth(self.expression(node["test"], locals_, depth), "when")
            if _is_unknown(condition):
                return dict(UNKNOWN)
            return self.expression(node["yes"] if condition else node["no"], locals_, depth)
        if kind == "access":
            target = self.expression(node["target"], locals_, depth)
            key = self.expression(node["key"], locals_, depth)
            if _is_unknown(target) or _is_unknown(key):
                return dict(UNKNOWN)
            if isinstance(target, list):
                if (_kind(key) != "number" or not 0 <= key <= 2**53 - 1
                        or key != int(key)):
                    raise TypeError("WTL list index requires a nonnegative safe integer")
                return target[int(key)] if key < len(target) else dict(UNKNOWN)
            if not isinstance(target, dict):
                raise TypeError("WTL access requires a record or list")
            if not isinstance(key, str):
                raise TypeError("WTL record key requires text")
            return target.get(key, dict(UNKNOWN))
        if kind == "compare":
            a = self.expression(node["a"], locals_, depth)
            b = self.expression(node["b"], locals_, depth)
            if _is_unknown(a) or _is_unknown(b):
                return dict(UNKNOWN)
            op = node["op"]
            if op in ("==", "!="):
                if _kind(a) is None or _kind(b) is None:
                    raise TypeError("Equality requires numbers, text or truth values")
                equal = _kind(a) == _kind(b) and a == b
                return equal if op == "==" else not equal
            if _kind(a) != "number" or _kind(b) != "number":
                raise TypeError("Ordering comparison requires numbers")
            return {"<": a < b, "<=": a <= b, ">": a > b, ">=": a >= b}[op]
        if kind == "not":
            v = self._truth(self.expression(node["v"], locals_, depth), "not")
            return dict(UNKNOWN) if _is_unknown(v) else not v
        if kind == "logic":
            op = node["op"]
            a = self._truth(self.expression(node["a"], locals_, depth), op)
            b = self._truth(self.expression(node["b"], locals_, depth), op)
            if op == "and":
                if a is False or b is False:
                    return False
                return dict(UNKNOWN) if _is_unknown(a) or _is_unknown(b) else True
            if a is True or b is True:
                return True
            return dict(UNKNOWN) if _is_unknown(a) or _is_unknown(b) else False
        if kind == "read":
            name = node["name"]
            if locals_ is not None:
                if name not in locals_:
                    raise NameError("Unknown operator parameter " + name)
                return locals_[name]
            if name not in self.scope:
                raise NameError("Unknown variable " + str(name))
            return self.scope[name]
        if kind == "neg":
            value = self.expression(node["v"], locals_, depth)
            if isinstance(value, bool) or not isinstance(value, (float, int)):
                raise TypeError("Unary negative requires number")
            return -value
        if kind == "binary":
            a = self.expression(node["a"], locals_, depth)
            b = self.expression(node["b"], locals_, depth)
            if (isinstance(a, bool) or isinstance(b, bool)
                    or not isinstance(a, (float, int))
                    or not isinstance(b, (float, int))):
                raise TypeError("Arithmetic requires numbers")
            op = node["op"]
            if op == "/" and b == 0:
                raise ValueError("Division by zero")
            if op == "%" and b == 0:
                raise ValueError("Wrap by zero")
            if op == "+":
                result = a + b
            elif op == "-":
                result = a - b
            elif op == "*":
                result = a * b
            elif op == "/":
                result = a / b
            elif op == "%":
                # Python's float % is floored modulo; the JS runtime matches it.
                result = float(a) % float(b)
            else:
                raise TypeError("Invalid WTL expression")
            if not math.isfinite(result):
                raise ValueError("Nonfinite arithmetic")
            return result
        if kind == "call":
            name = node["name"]
            args = [self.expression(item, locals_, depth) for item in node["args"]]
            operator = self.operators.get(name)
            if operator is not None:
                if depth >= 8:
                    raise ValueError("Wyrdrune operator recursion depth exceeded")
                params = operator["params"]
                if len(args) != len(params):
                    raise TypeError("Operator " + name + " expects " + str(len(params)) + " arguments")
                return self.expression(operator["body"], dict(zip(params, args)), depth + 1)
            if name in PURE_OPERATIONS:
                arity, operation = PURE_OPERATIONS[name]
                if len(args) != arity:
                    raise TypeError(name + " expects " + str(arity) + " arguments")
                return operation(*args)
            if name == "whisper":
                raise HardStop("whisper requires mobius spiced")
            if locals_ is not None:
                raise RuntimeError("Native pure operators cannot invoke host or ritual bridges")
            if name == "enochian":
                if len(args) not in (1, 2):
                    raise TypeError("enochian(text[,sourceLabel]) requires one or two arguments")
                return _enochian(*args)
            if name == "angelicLetter":
                if len(args) != 1:
                    raise TypeError("angelicLetter(index) requires one argument")
                return _letter(*args)
            if name == "votive":
                if len(args) != 2:
                    raise TypeError("votive(name,dedication) requires two arguments")
                return _votive(*args)
            if name == "pick":
                if (len(args) != 2 or not isinstance(args[0], list) or not args[0]
                        or isinstance(args[1], bool) or not isinstance(args[1], (int, float))
                        or not math.isfinite(args[1])):
                    raise TypeError("pick(options,n) requires a non-empty list and a finite number")
                return args[0][int(math.floor(args[1])) % len(args[0])]
            if name == "bridge":
                raise HardStop("Bridge capability unavailable: Python backend is pure")
            if name == "star":
                raise RuntimeError("Star trigonometric geometry not yet parity-certified")
            raise NameError("Unknown WTL function " + str(name))
        raise HardStop("Invalid WTL expression")

    def execute(self):
        units = self.ir.get("units")
        if not isinstance(units, list):
            raise TypeError("Invalid WTL IR")
        if any(unit.get("spiced") for unit in units):
            raise HardStop("mobius spiced is not supported by the Python backend")
        # A scoped unit is one lineage cycle (see runtime.mjs): staged emits, require,
        # rollback before Return, halt after it, checkpoints chained to the lineage root.
        lineage_root = None
        if self.continuing:
            lineage_root = digest({"source_hash": self.ir["sourceHash"], "ir_digest": digest(self.ir),
                                   "seeds": self.register, "participant": None, "intent": None})
        self.lineage_root = lineage_root
        self.checkpoints = []
        self.status = "committed"
        self.verdict = None
        self.completed = 0
        for unit_index, unit in enumerate(units):
            if unit.get("k") != "mobius" or len(unit.get("phases", [])) != 8:
                raise TypeError("Invalid WTL IR")
            if unit.get("scope") not in (None, "carried"):
                raise TypeError("Invalid WTL IR")
            carried = unit.get("scope") == "carried"
            carried_in = self.register
            out = {}
            if carried:
                carries_out = [x["name"] for x in unit["phases"][7]["body"] if x.get("k") == "carry"]
                if self.register and carries_out and _shape(self.register) != sorted(carries_out):
                    raise TypeError("carry must bind exactly the seeds")
                self.scope = dict(self.register)
            else:
                self.scope = self.environment
            staged = [] if carried else None
            committed = not carried
            phase_now = None
            try:
                for index, phase in enumerate(unit["phases"]):
                    if phase.get("phase") != PHASES[index]:
                        raise TypeError("Noncanonical Eightfold phase order")
                    phase_now = PHASES[index]
                    self.tick()
                    target = self.output if committed else staged
                    before = len(target)
                    for stmt in phase["body"]:
                        self.tick()
                        kind = stmt["k"]
                        if kind == "let":
                            name = stmt["name"]
                            if name in self.scope:
                                raise SyntaxError("Duplicate binding " + name)
                            self.scope[name] = self.expression(stmt["e"])
                        elif kind == "set":
                            name = stmt["name"]
                            if name not in self.scope:
                                raise NameError("Unknown binding " + name)
                            self.scope[name] = self.expression(stmt["e"])
                        elif kind == "emit":
                            target.append(self.expression(stmt["e"]))
                        elif kind == "carry" and carried and PHASES[index] == "transcend":
                            out[stmt["name"]] = self.expression(stmt["e"])
                        elif kind == "require" and carried and PHASES[index] == "verify":
                            value = self.expression(stmt["e"])
                            if value is True:
                                pass
                            elif value is False or _is_unknown(value):
                                raise Verdict(stmt.get("reason",
                                              "require is unknown" if _is_unknown(value) else "require failed"))
                            else:
                                raise TypeError("require needs a truth value")
                        else:
                            raise HardStop("Invalid statement")
                    self.receipts.append({
                        "phase": PHASES[index],
                        "emitted": len(target) - before,
                        "operations": self.operations,
                        "sourceHash": self.ir["sourceHash"],
                        "principalId": None,
                    })
                    if not committed and PHASES[index] == "return":
                        self.output.extend(staged)
                        staged = None
                        committed = True
                if carried:
                    following = _carry_record(out, "carry") if out else self.register
                    cycle = len(self.checkpoints) + 1
                    checkpoint = {
                        "cycle": cycle,
                        "face": "outer" if cycle % 2 else "inner",
                        "prev": lineage_root if cycle == 1 else digest(self.checkpoints[-1]),
                        "state": digest(self.scope),
                        "carry": digest(following),
                    }
                    self.register = following
                    self.checkpoints.append(checkpoint)
                    self.crossings.append({
                        "unit": unit_index,
                        "carried_in": digest(carried_in),
                        "carried_out": digest(self.register),
                        "names": sorted(self.register),
                    })
                self.completed += 1
            except HardStop as error:
                if getattr(error, "code", None) == "WTL_OPERATION_BUDGET":
                    rows = [{"status": "completed", "phase": row["phase"],
                             "emitted": row["emitted"], "operations": row["operations"]}
                            for row in self.receipts]
                    rows.append({"status": "stopped", "unit": unit_index, "phase": phase_now,
                                 "reason": "operation-budget", "operations": self.operations - 1,
                                 "limit": self.max_operations,
                                 "stagedOutputDiscarded": carried and not committed})
                    error.trace = {"schema": "wyrdrune.stop-trace/v0.1", "rows": rows}
                raise
            except Exception as error:
                if not carried:
                    raise
                self.status = "halted" if committed else "rolled-back"
                self.verdict = {"status": "failed", "unit": unit_index, "phase": phase_now,
                                "reason": str(error), "committed_output": committed}
                break
        self.scope = self.environment
        result = {
            "schema": "wyrdrune.execution/v0.1",
            "sourceHash": self.ir["sourceHash"],
            "output": self.output,
            "bindings": self.environment,
            "receipts": self.receipts,
            "withness": {"center": "withness",
                         "completedCycles": self.completed if self.continuing else len(units)},
        }
        if self.continuing:
            result["continuity"] = {
                "schema": "wyrdrune.continuity/v0.1",
                "seeds_digest": self.seeds_digest,
                "carry": self.register,
                "carry_digest": digest(self.register),
                "crossings": self.crossings,
            }
            result["status"] = self.status
            result["verdict"] = self.verdict
            result["checkpoints"] = self.checkpoints
            result["lineage"] = {"root": self.lineage_root, "intent": None}
        return result


def main():
    raw = sys.stdin.buffer.read(2_000_001)
    if len(raw) > 2_000_000:
        raise ValueError("WTL input too large")
    envelope = json.loads(raw.decode("utf-8"))
    ir = envelope["ir"]
    limit = envelope.get("maxOperations", 10000)
    result = Execution(ir, limit, envelope.get("seeds")).execute()
    sys.stdout.write(json.dumps(result, ensure_ascii=False, allow_nan=False, separators=(",", ":")))
    sys.stdout.write("\n")


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        sys.stderr.write(type(error).__name__ + ": " + str(error) + "\n")
        if isinstance(error, HardStop) and getattr(error, "code", None) == "WTL_OPERATION_BUDGET" and hasattr(error, "trace"):
            sys.stderr.write(json.dumps(error.trace, separators=(",", ":")) + "\n")
        sys.exit(1)
