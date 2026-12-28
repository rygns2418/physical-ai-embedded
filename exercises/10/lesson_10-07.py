def simulate(last_cost):
    jobs = [("A",0,3,6), ("B",1,2,3), ("C",2,last_cost,7)]
    left = {name: cost for name,_,cost,_ in jobs}
    now, order, late = 0, [], []
    while any(left.values()):
        ready = [(due,name) for name,start,_,due in jobs
                 if start <= now and left[name]]
        if ready:
            due, name = min(ready)
            left[name] -= 1
            order.append(name)
            if left[name] == 0 and now+1 > due:
                late.append((name, now+1-due))
        else:
            order.append(".")
        now += 1
    print("".join(order), late)
simulate(2)
simulate(3)
