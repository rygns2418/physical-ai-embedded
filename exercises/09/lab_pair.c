#include <linux/module.h>
#include <linux/platform_device.h>
#include <linux/err.h>

static bool match;
module_param(match, bool, 0444);
static struct platform_device *sample;

static int lab_probe(struct platform_device *pdev)
{
    dev_info(&pdev->dev, "book: probe OK\n");
    return 0;
}

static struct platform_driver lab_driver = {
    .driver = { .name = "book-encoder" },
    .probe = lab_probe,
};

static int __init lab_start(void)
{
    const char *name = match ? "book-encoder" : "book-other";
    int ret = platform_driver_register(&lab_driver);

    if (ret)
        return ret;
    sample = platform_device_register_simple(name, PLATFORM_DEVID_NONE,
                                             NULL, 0);
    if (IS_ERR(sample)) {
        platform_driver_unregister(&lab_driver);
        return PTR_ERR(sample);
    }
    return 0;
}

static void __exit lab_stop(void)
{
    platform_device_unregister(sample);
    platform_driver_unregister(&lab_driver);
}

module_init(lab_start);
module_exit(lab_stop);
MODULE_LICENSE("GPL");
MODULE_DESCRIPTION("Textbook virtual platform pair");
