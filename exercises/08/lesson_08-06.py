def validate(node):
    if "sample-hz" not in node:
        return "missing"
    rate = node["sample-hz"]
    if type(rate) is not int:
        return "type"
    if rate not in (100, 200, 400):
        return "value"
    return "ok"
for node in [{}, {"sample-hz":"200"},
             {"sample-hz":250}, {"sample-hz":200}]:
    print(validate(node))
