"""MotionBricks' SOMA engine on onnxruntime's CPU, for a Mac with no NVIDIA GPU (Counterstance's MotionBricks spike, 2026-11-01).

NVIDIA's engine (motionbricks/model/soma/engine.py) encodes and decodes with Warp kernels and runs the network through TensorRT,
which needs CUDA. This keeps every one of NVIDIA's Warp kernels (on Warp's CPU device) and swaps only the network call for
onnxruntime's CPUExecutionProvider. The ONNX graph is protobuf data: nothing is unpickled.

Use: import with the repo path given on the command line (scripts run with python -I, so nothing is imported from the cwd).
"""
import sys, types
from types import MappingProxyType


def setup(repo):
    # motionbricks.inference.engine imports tensorrt at module level; only its runtime paths touch it, which this engine never calls
    if 'tensorrt' not in sys.modules:
        class _Meta(type):  # any attribute, at any depth, is a class (trt.Logger.INTERNAL_ERROR is read and trt.ILogger subclassed at import)
            def __getattr__(cls, k): return _Stub
        class _Stub(metaclass=_Meta):
            def __init__(self, *a, **k): pass
        m = types.ModuleType('tensorrt'); m.__getattr__ = lambda k: _Stub; sys.modules['tensorrt'] = m
    if repo not in sys.path:
        sys.path.insert(0, repo)
    import warp as wp
    wp.config.quiet = True
    wp.init()
    wp.set_device('cpu')
    import numpy as np
    import onnxruntime as ort
    from motionbricks.model.soma.engine import MotionBricksSOMAEngine
    from motionbricks.model.engine import MotionBricksEngine

    class _Timer:
        milliseconds = {}
        def stage(self, name):
            import contextlib
            return contextlib.nullcontext()
        def read(self):
            pass

    class ORTSomaEngine(MotionBricksSOMAEngine):
        def __init__(self, onnx_path, *, model_to_runtime=wp.transform_identity(), threads=2):
            o = ort.SessionOptions()
            o.intra_op_num_threads = threads
            o.inter_op_num_threads = 1
            self._sess = ort.InferenceSession(str(onnx_path), o, providers=['CPUExecutionProvider'])
            self._closed = False
            self._specs = MappingProxyType({s.name: s for s in self.contract.tensor_specs})
            self._buffers = {n: wp.zeros(s.shape, dtype=wp.dtype_from_numpy(s.dtype), device='cpu') for n, s in self._specs.items()}
            self.contract.validate_tensor_specs(self._specs)
            self._use_cuda_graph = False
            self._model_to_runtime = wp.transform(model_to_runtime)
            self._runtime_to_model = wp.transform_inverse(self._model_to_runtime)
            self.timer = _Timer()
            self._alignment = wp.empty(1, dtype=wp.transform, device='cpu')
            self._generated_frame_count = wp.empty(1, dtype=wp.int32, device='cpu')
            self._initialize_pose_layout()

        device = property(lambda self: wp.get_device('cpu'))
        stream = property(lambda self: None)
        tensor_specs = property(lambda self: self._specs)
        cuda_graph_baked = property(lambda self: True)

        def device_tensor(self, name):
            return self._buffers[name]

        def enqueue_async(self):
            ins = {i.name: self._buffers[i.name].numpy() for i in self._sess.get_inputs()}
            outs = self._sess.run(None, ins)
            for o, v in zip(self._sess.get_outputs(), outs):
                self._buffers[o.name].assign(v.astype(self._specs[o.name].dtype))

        def synchronize(self):
            wp.synchronize_device('cpu')

        def close(self):
            self._closed = True

        def _ensure_open(self):
            assert not self._closed

        def __enter__(self):
            return self

        def __exit__(self, *a):
            self.close()

    return wp, np, ORTSomaEngine
