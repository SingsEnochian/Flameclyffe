"""Read-only simulated beach observations; no network, personal data, or write tools."""
from pathlib import Path
import csv, json, sys
SOURCE=Path(__file__).with_name('Brians-Tides.csv')
def observe(day: int):
    if type(day) is not int or not 1<=day<=365:
        raise ValueError("day must be an integer 1–365")
    with SOURCE.open(newline='',encoding='utf-8') as f:
        row=next(r for r in csv.DictReader(f) if int(r['Model day'])==day)
    return {"world":"Brians Beach","kind":"simulated textbook ocean",
            "day":day,"one_moon_range_cm":float(row["1 moon(s) range cm"]),
            "two_moon_range_cm":float(row["2 moon(s) range cm"])}
def prefix(obs, moons):
    if type(moons) is not int or moons not in (1,2):
        raise ValueError("choose one or two moons")
    # The requested view precedes a shared suffix; the two ranges are actual observation fields.
    return (f"mobius {{ perceive {{ let moons = {moons} ; let single = {obs['one_moon_range_cm']} ; "
            f"let double = {obs['two_moon_range_cm']} ; }} compress {{ let tideone = single ; "
            "let tidetwo = double ; let x = 1 ; set x = x + 1 ; } release { } verify { } "
            "integrate { } choose { } return { emit")
def expected(obs, moons):
    return ("tideone",obs["one_moon_range_cm"]) if moons==1 else ("tidetwo",obs["two_moon_range_cm"])
def finish(p, name):
    if name not in ("tideone","tidetwo"):
        raise ValueError("unknown result binding")
    return p+" "+name+" ; } transcend { } }"
if __name__=="__main__":
    print(json.dumps(observe(int(sys.argv[1])),indent=2))
