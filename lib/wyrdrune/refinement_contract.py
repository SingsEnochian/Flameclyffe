"""Independent pure-backend interpretation of host numeric refinement contracts.

WTL numbers are binary64. The contract classifies constant arithmetic only;
dynamic expressions must be checked at their actual binding boundary.
"""
import math
import unicodedata

UNKNOWN = object()
MAX_SAFE_INTEGER = 2**53 - 1


def _ident(name):
    return (isinstance(name, str) and bool(name)
            and (name[0] == "_" or unicodedata.category(name[0]).startswith("L"))
            and all(c == "_" or unicodedata.category(c)[0] in "LN" for c in name[1:]))


def _binary64(value):
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    try:
        return float(value)
    except OverflowError:
        return None


def _finite(value):
    n = _binary64(value)
    return n is not None and math.isfinite(n)


def _safe_int(value):
    return _finite(value) and abs(float(value)) <= MAX_SAFE_INTEGER and float(value).is_integer()


class RefinementContract:
    def __init__(self, declarations):
        if not isinstance(declarations, list) or len(declarations) > 64:
            raise TypeError("Refinements require at most 64 declarations")
        self.by_name = {}
        for item in declarations:
            if (not isinstance(item, dict) or not _ident(item.get("name"))
                    or item.get("type") not in ("real", "integer")
                    or not _finite(item.get("min")) or not _finite(item.get("max"))
                    or float(item["min"]) > float(item["max"]) or item["name"] in self.by_name):
                raise TypeError("Invalid or duplicate refinement")
            if item["type"] == "integer" and not (_safe_int(item["min"]) and _safe_int(item["max"])):
                raise TypeError("Integer refinement requires safe integer bounds")
            self.by_name[item["name"]] = {
                "name": item["name"], "type": item["type"],
                "min": float(item["min"]), "max": float(item["max"]),
            }

    def accepts(self, name, value):
        rule = self.by_name.get(name)
        if rule is None:
            return True
        return (_finite(value) and rule["min"] <= float(value) <= rule["max"]
                and (rule["type"] != "integer" or _safe_int(value)))

    def inspect(self, ir):
        if not isinstance(ir, dict) or ir.get("schema") != "wyrdrune.ir/v0.1" or not isinstance(ir.get("units"), list):
            raise TypeError("Invalid WTL IR")
        obligations = []
        for unit, u in enumerate(ir["units"]):
            for phase in u["phases"]:
                for statement, stmt in enumerate(phase["body"]):
                    if stmt["k"] not in ("let", "set", "carry") or stmt["name"] not in self.by_name:
                        continue
                    value = _constant(stmt["e"])
                    status = ("runtime-required" if value is UNKNOWN else
                              "proved-constant" if self.accepts(stmt["name"], value) else "violated-constant")
                    obligations.append({"unit": unit, "phase": phase["phase"], "statement": statement,
                                        "binding": stmt["name"], "operation": stmt["k"], "status": status})
        return {"schema": "wyrdrune.refinements/v0.1", "sourceHash": ir["sourceHash"],
                "declarations": list(self.by_name.values()), "obligations": obligations}

    def assert_ir(self, ir):
        report = self.inspect(ir)
        for obligation in report["obligations"]:
            if obligation["status"] == "violated-constant":
                raise ValueError("Refinement violated at " + obligation["phase"] + ": " + obligation["binding"])
        return report


def _constant(expr):
    if not isinstance(expr, dict):
        return UNKNOWN
    kind = expr.get("k")
    if kind == "literal":
        return expr.get("v")
    if kind == "neg":
        value = _binary64(_constant(expr.get("v")))
        return -value if value is not None else UNKNOWN
    if kind == "binary" and expr.get("op") in ("+", "-", "*", "/"):
        a = _binary64(_constant(expr.get("a")))
        b = _binary64(_constant(expr.get("b")))
        op = expr["op"]
        if a is None or b is None or (op == "/" and b == 0):
            return UNKNOWN
        value = a + b if op == "+" else a - b if op == "-" else a * b if op == "*" else a / b
        return value if math.isfinite(value) else UNKNOWN
    return UNKNOWN
