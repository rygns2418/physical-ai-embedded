stages = ['BL1', 'BL2', 'BL31', 'U-Boot', 'Linux']
base = [0, 7, 45, 82, 210]
test = [0, 7, 45, 142, 270]
for i in range(1, len(stages)):
    before = base[i] - base[i-1]
    after = test[i] - test[i-1]
    print(stages[i-1], stages[i], before, after, after-before)
