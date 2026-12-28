width, height = 320, 240
free = (20 - 8) * 1024
for bpp in (1, 2, 3):
    row = width * bpp
    print(bpp, row * height, free // row, free % row)
