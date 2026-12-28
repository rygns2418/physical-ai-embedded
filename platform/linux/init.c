// SPDX-License-Identifier: GPL-2.0
// Static /init for the teaching VM. There are no subprocesses or shell.
#define _DEFAULT_SOURCE
#include <errno.h>
#include <fcntl.h>
#include <limits.h>
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mount.h>
#include <termios.h>
#include <unistd.h>

#define LIMIT_PATH "/sys/bus/platform/devices/book-axis/limit_mrad"

static _Noreturn void stop(const char *what)
{
    perror(what);
    // PID 1 exiting would panic the guest. Do not issue commands on failure.
    for (;;)
        pause();
}

static void serial_raw(void)
{
    int fd = open("/dev/ttyAMA0", O_RDWR | O_NOCTTY);
    struct termios t;

    if (fd < 0 || tcgetattr(fd, &t) != 0)
        stop("open ttyAMA0");
    cfmakeraw(&t);                 // No local echo, CR/LF remapping or signals.
    t.c_cflag |= CLOCAL | CREAD;
    t.c_cc[VMIN] = 1;
    t.c_cc[VTIME] = 0;
    if (tcsetattr(fd, TCSANOW, &t) != 0)
        stop("raw ttyAMA0");
    for (int i = 0; i < 3; ++i)
        if (dup2(fd, i) < 0)
            stop("dup2");
    if (fd > 2)
        close(fd);
}

static bool number(const char **p, char delim, long low, long high, long *out)
{
    const char *s = *p;
    char *end;
    if (*s == '-' || *s == '+')
        ++s;
    if (*s < '0' || *s > '9')
        return false;
    errno = 0;
    long n = strtol(*p, &end, 10);
    if (errno || *end != delim || n < low || n > high)
        return false;
    *out = n;
    *p = end + (delim != '\0');
    return true;
}

#ifdef ENABLE_POLICY
#include "predict.h"
#endif

static long read_limit(void)
{
    char buf[32];
    long value;
    const char *p = buf;
    if (mount("sysfs", "/sys", "sysfs", MS_NOSUID | MS_NODEV | MS_NOEXEC, NULL))
        stop("mount sysfs");
    int fd = open(LIMIT_PATH, O_RDONLY);
    if (fd < 0)
        stop(LIMIT_PATH);
    ssize_t count = read(fd, buf, sizeof(buf) - 1);
    if (count < 0)
        stop("read limit_mrad");
    close(fd);
    buf[count] = '\0';
    if (!number(&p, '\n', 1, 10000, &value) || p != buf + count) {
        errno = EINVAL;
        stop("invalid limit_mrad");
    }
    return value;
}

static void relay(const char *line, long limit)
{
    long seq, target, field;
    if (!strcmp(line, "E 0 FORMAT")) {
        printf("R %s\n", line);
        return;
    }
    if (!line[0] || line[1] != ' ')
        return;
    const char *p = line + 2;
    if (!number(&p, ' ', 1, 2147483647L, &seq))
        return;
#ifdef ENABLE_POLICY
    if (line[0] == 'G') {
        policy_request(p, seq, limit);
        return;
    }
#endif
    if (line[0] == 'P') {
        if (!number(&p, '\0', -10000, 10000, &target))
            return;
        if (target > limit)
            target = limit;
        if (target < -limit)
            target = -limit;
        printf("C %ld %ld\n", seq, target);
    } else if (line[0] == 'S') {
        // Preserve the original bytes, including the MCU's tick counter.
        for (int i = 0; i < 3; ++i)
            if (!number(&p, ' ', LONG_MIN, LONG_MAX, &field))
                return;
        if (!strcmp(p, "OK") || !strcmp(p, "LIMIT") || !strcmp(p, "HOLD"))
            printf("R %s\n", line);
    } else if (line[0] == 'E' && !strcmp(p, "STALE")) {
        printf("R %s\n", line);
    }
}

int main(void)
{
    char line[128];
    size_t used = 0;
    bool discard = false;
    if (getpid() != 1) {
        fputs("Run as /init inside the guest only.\n", stderr);
        return 1;
    }
    serial_raw();
    setvbuf(stdout, NULL, _IONBF, 0);
    long limit = read_limit();
    printf("READY AP %ld\n", limit);
    for (;;) {
        unsigned char bytes[64];
        ssize_t n = read(STDIN_FILENO, bytes, sizeof(bytes));
        if (n < 0 && errno == EINTR)
            continue;
        if (n <= 0)
            stop("read ttyAMA0");
        for (ssize_t i = 0; i < n; ++i) {
            unsigned char c = bytes[i];
            if (c == '\n') {
                if (!discard) {
                    line[used] = '\0';
                    relay(line, limit);
                }
                discard = false;
                used = 0;
            } else if (c < 32 || c > 126 || used == sizeof(line) - 1) {
                discard = true;    // Discard through LF, including any valid-looking suffix.
            } else if (!discard) {
                line[used++] = (char)c;
            }
        }
    }
}
