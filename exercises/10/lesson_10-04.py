release = 5
for hard, thread in [(90, 0), (12, 78)]:
    independent = max(release, hard)
    needs_sample = max(release, hard + thread)
    print(hard, independent - release, needs_sample - release)
