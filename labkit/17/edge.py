import numpy as np
import onnx
from onnx import helper as h, TensorProto as T
import onnxruntime as ort
from time import perf_counter_ns
x = h.make_tensor_value_info("x", T.FLOAT, [1,2])
y = h.make_tensor_value_info("y", T.FLOAT, [1,1])
w = h.make_tensor("w", T.FLOAT, [2,1], [2., -0.5])
node = h.make_node("MatMul", ["x","w"], ["y"])
graph = h.make_graph([node], "feedback", [x], [y], [w])
model = h.make_model(graph, opset_imports=[h.make_opsetid("",17)], ir_version=9)
onnx.checker.check_model(model)
runtime = ort.InferenceSession(model.SerializeToString(), providers=["CPUExecutionProvider"])
values = {"x":np.array([[0.25,0.4]], dtype=np.float32)}
for _ in range(30):
    out = runtime.run(None, values)[0]
np.testing.assert_allclose(out, [[0.3]], atol=1e-6)
times = []
for _ in range(1000):
    t = perf_counter_ns()
    runtime.run(None, values)
    times.append((perf_counter_ns()-t)/1000)
print(f"y={out.item():.3f}")
print("p50 p95 p99 (us)", np.round(np.percentile(times,[50,95,99]),2))
