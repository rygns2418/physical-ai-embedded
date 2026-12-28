// SPDX-License-Identifier: GPL-2.0
/* Teaching device on QEMU virt. No physical registers or motor output. */
#include <linux/device.h>
#include <linux/module.h>
#include <linux/of.h>
#include <linux/platform_device.h>
#include <linux/property.h>
#include <linux/slab.h>
#include <linux/sysfs.h>

struct book_axis {
	u32 limit_mrad;
};

static ssize_t limit_mrad_show(struct device *dev, struct device_attribute *attr,
			       char *buf)
{
	const struct book_axis *axis = dev_get_drvdata(dev);

	return sysfs_emit(buf, "%u\n", axis->limit_mrad);
}
static DEVICE_ATTR_RO(limit_mrad);

static struct attribute *book_attrs[] = {
	&dev_attr_limit_mrad.attr,
	NULL,
};
ATTRIBUTE_GROUPS(book);

static int book_probe(struct platform_device *pdev)
{
	struct device *dev = &pdev->dev;
	struct book_axis *axis;
	const char *key = "book,limit-mrad";
	int ret;

	axis = devm_kzalloc(dev, sizeof(*axis), GFP_KERNEL);
	if (!axis)
		return -ENOMEM;
	if (device_property_count_u32(dev, key) != 1)
		return dev_err_probe(dev, -EINVAL, "expected one %s cell\n", key);
	ret = device_property_read_u32(dev, key, &axis->limit_mrad);
	if (ret)
		return dev_err_probe(dev, ret, "cannot read %s\n", key);
	if (!axis->limit_mrad || axis->limit_mrad > 10000)
		return dev_err_probe(dev, -ERANGE, "invalid limit in mrad\n");

	platform_set_drvdata(pdev, axis);
	dev_info(dev, "probe limit_mrad=%u\n", axis->limit_mrad);
	return 0;
}

static const struct of_device_id book_ids[] = {
	{ .compatible = "book,axis-limit-v1" },
	{ }
};
MODULE_DEVICE_TABLE(of, book_ids);

static struct platform_driver book_driver = {
	.probe = book_probe,
	.driver = {
		.name = "book-limit",
		.of_match_table = book_ids,
		.dev_groups = book_groups,
	},
};
builtin_platform_driver(book_driver);
MODULE_LICENSE("GPL");
