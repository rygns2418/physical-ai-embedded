def exchange(forward, reverse, processing):
    offset = 50
    t1 = 1000
    t2 = t1 + forward + offset
    t3 = t2 + processing
    t4 = t1 + forward + reverse + processing
    rtt = (t4-t1) - (t3-t2)
    estimate = ((t2-t1)+(t3-t4))/2
    assert rtt == forward+reverse
    assert estimate-offset == (forward-reverse)/2
    print(rtt, estimate, estimate-offset)
exchange(40, 40, 20)
exchange(60, 20, 20)
exchange(20, 60, 20)
exchange(40, 40, 500)
exchange(0, 0, 0)
