def replay(n, events):
    assert n >= 2
    buf = [None] * n
    head = tail = empty = accepted = 0
    read, lost = [], []
    for token in events:
        if token == '-':
            if tail == head:
                empty += 1
            else:
                read.append(buf[tail])
                tail = (tail + 1) % n
        elif (head + 1) % n == tail:
            lost.append(token)
        else:
            buf[head] = token
            head = (head + 1) % n
            accepted += 1
        assert accepted - len(read) == (head - tail) % n
    return ''.join(read), ''.join(lost), empty, head, tail

for size in (4, 5):
    print(replay(size, 'ABCD--EF----'))
assert replay(2, '-AB-')[:3] == ('A', 'B', 1)
