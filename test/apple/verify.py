"""Check Web Audio output in the simulator before and after finger release."""
import json, sys
raw=open(sys.argv[1]).read().strip()
events=[]
while raw:
    rec,end=json.JSONDecoder().raw_decode(raw)
    events.append(rec)
    raw=raw[end:].lstrip()
events.sort(key=lambda e:e["at"])
assert not [e for e in events if e["kind"] in ("error","rejection") or e.get("warning")], "Runtime error or warning"
assert not [e for e in events if e.get("overflow",0)>1 or e.get("fits") is False], "Layout overflow"
swipes=[e for e in events if e["kind"]=="pointerup" and e["complete"]]
assert len(swipes)>=3, "Incomplete gestures"
first_failed=False
for swipe in swipes:
    group=[e for e in events if e.get("gesture")==swipe["gesture"]]
    down=next(e for e in group if e['kind']=='down')
    assert down["pointer"]=="touch" and down["trusted"], "Expected a trusted touch"
    voice=next((e for e in group if e["kind"]=="end"),None)
    assert voice, "No completion report"
    if not voice["during"] or voice["peak"]<=.001:
        print("Missing sound during",down)
        if swipe["gesture"]==1:
            first_failed=True
            continue
        raise AssertionError("Silent drag after tapping Hear word")
    print(down["word"],swipe["duration"],"ms swipe. First nonzero audio",voice["first"],"ms.")
f=next(e for e in events if e["kind"]=="tap" and e.get("label")=="Sound f as in fish")
assert any(e["kind"]=="audible" and e["at"]>f["at"] and e["at"]<f["at"]+1500 for e in events), "No f sound"

print("Isolated f produced audio")
if first_failed:
    sys.exit("First swipe silent. Subsequent swipes worked after Hear word.")
