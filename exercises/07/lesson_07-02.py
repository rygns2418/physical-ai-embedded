config = {"transport":"y", "block":"m", "ext4":"m"}
needed = set(config)
for early in [set(), {"block"}, {"block", "ext4"}]:
    ready = {k for k, v in config.items()
             if v == "y" or (v == "m" and k in early)}
    missing = sorted(needed - ready)
    print(",".join(missing) if missing else "mount-ready")
