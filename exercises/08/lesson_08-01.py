nodes = {
    "serial@1000": {"compatible": ["lab,v2","lab,v1"]},
    "serial@2000": {"compatible": ["lab,v1"], "status": "disabled"},
    "timer@3000": {"compatible": ["lab,timer"], "status": "okay"}}
for name, props in nodes.items():
    enabled = props.get("status", "okay") in ("ok", "okay")
    match = enabled and "lab,v1" in props["compatible"]
    print("/soc/" + name, enabled, match)
