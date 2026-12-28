next_check = {"loader":"console", "kernel":"storage",
              "vda":"root-and-fs", "mounted":"init", "pid1":"app"}
logs = [
    [(0, "loader"), (110, "kernel"), (320, "vda")],
    [(110, "kernel"), (320, "vda"), (420, "mounted")],
    [(420, "mounted"), (590, "pid1")]]
for events in logs:
    t, name = events[-1]
    print(t, next_check[name])
