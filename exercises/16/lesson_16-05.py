chunks = [[10,20,30],[21,31,41],[32,42,52]]
for t in range(5):
    votes = []
    for start, seq in enumerate(chunks):
        k = t-start
        if 0 <= k < len(seq):
            votes.append(seq[k])
    print(t, votes, sum(votes)/len(votes))
