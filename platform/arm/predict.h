/* Included only in the optional /init compiled by arm/build.sh. */
#include <math.h>
#include "weights.h"

/* G step x_um y_um last1_mrad last2_mrad -> A step cmd1_mrad cmd2_mrad */
static void policy_request(const char *p, long seq, long limit)
{
    long x_um, y_um, q1, q2;
    if (!number(&p, ' ', -320000, 320000, &x_um) ||
        !number(&p, ' ', -320000, 320000, &y_um) ||
        !number(&p, ' ', -1000, 1000, &q1) ||
        !number(&p, '\0', -1000, 1000, &q2))
        return;
    double x = x_um/1000., y = y_um/1000.;
    double r = (hypot(x, y)-245.)/65.;
    double f[8] = {1., atan2(y, x), r, r*r, r*r*r, r*r*r*r, q1/1000., q2/1000.};
    long command[2];
    for (int i = 0; i < 2; ++i) {
        double sum = 0;
        for (int j = 0; j < 8; ++j)
            sum += (codes[i][j]*scales[i])*f[j];
        long v = (long)nearbyint(sum);
        command[i] = v < -limit ? -limit : v > limit ? limit : v;
    }
    printf("A %ld %ld %ld\n", seq, command[0], command[1]);
}
