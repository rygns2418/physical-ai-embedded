intervals = [(100, 98, 95, 0, 3),
             (100, 100, 99, 3, 4),
             (100, 100, 100, 4, 2)]
for irq, put, read, start, end in intervals:
    before_queue = irq - put
    unexplained = start + put - read - end
    print(before_queue, unexplained)
