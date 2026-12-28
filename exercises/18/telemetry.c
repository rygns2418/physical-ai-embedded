/* 호스트에서 실행하는 송신 모형이다. 실제 센서나 모터에 접근하지 않는다. */
#include <stdint.h>
#include <stdio.h>

enum { FRAME_SIZE = 9 };

struct sample {
    uint16_t seq;
    uint32_t stamp_ms;
    int16_t error_mm;  /* 목표선이 카트의 왼쪽에 있을 때 양수 */
};

/* 구조체의 패딩과 호스트 바이트 순서에 의존하지 않도록 직접 기록한다. */
static void put_le16(uint8_t *dst, uint16_t value)
{
    dst[0] = (uint8_t)value;
    dst[1] = (uint8_t)(value >> 8);
}

static void encode(uint8_t *frame, const struct sample *s)
{
    unsigned sum = 0;
    put_le16(frame, s->seq);
    for (unsigned i = 0; i < 4u; ++i) {
        frame[2 + i] = (uint8_t)(s->stamp_ms >> (8u * i));
    }
    /* 음수도 16비트 부호 없는 정수로 변환해 하위 바이트부터 쓴다. */
    put_le16(frame + 6, (uint16_t)s->error_mm);
    for (unsigned i = 0; i < FRAME_SIZE - 1u; ++i) {
        sum += frame[i];
    }
    frame[8] = (uint8_t)sum;
}

int main(void)
{
    static const struct sample samples[] = {
        {1, 100, 20}, {2, 150, 100}, {3, 200, -100},
        {4, 300, -50}, {5, 350, -100}, {6, 400, 0}
    };
    const size_t count = sizeof samples / sizeof samples[0];
    FILE *out = NULL;
#ifdef _MSC_VER
    if (fopen_s(&out, "telemetry.bin", "wb") != 0) {
#else
    out = fopen("telemetry.bin", "wb");
    if (out == NULL) {
#endif
        perror("telemetry.bin");
        return 1;
    }

    for (size_t i = 0; i < count; ++i) {
        uint8_t frame[FRAME_SIZE];
        encode(frame, &samples[i]);
        if (fwrite(frame, 1, sizeof frame, out) != sizeof frame) {
            perror("fwrite");
            fclose(out);
            return 1;
        }
    }
    if (fclose(out) != 0) {
        perror("fclose");
        return 1;
    }
    printf("telemetry.bin frames=%zu bytes=%zu\n", count, count * FRAME_SIZE);
    return 0;
}
