unsigned advance(unsigned a, unsigned b, unsigned scale, unsigned limit) {
    unsigned sum = (a + b) * scale;
    return sum < limit ? sum : limit;
}
