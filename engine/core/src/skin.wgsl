// Skinning: a skinned mesh's vertices posed by its bones, on the GPU, into the mesh's own vertex buffer, which the passes then draw
// and the ray tracing builds from like any other mesh. Each vertex is moved by up to four bones, by weight (as three.js skins:
// the bones' matrices come already in the mesh's own space, bind matrix and its inverse folded in, js/three-bridge.js).

@group(0) @binding(0) var<storage, read> src: array<f32>;            // the mesh at rest: 8 floats a vertex (position, normal, uv)
@group(0) @binding(1) var<storage, read> skin: array<u32>;           // 8 words a vertex: four bone indices, four weights (as bits)
@group(0) @binding(2) var<storage, read> bones: array<mat4x4f>;
@group(0) @binding(3) var<storage, read_write> dst: array<f32>;      // the mesh posed, laid out as at rest

@compute @workgroup_size(64) fn cs_skin(@builtin(global_invocation_id) id: vec3u) {
  let v = id.x;
  if (v >= arrayLength(&src) / 8u) { return; }
  let b = v * 8u;
  var m = mat4x4f(vec4f(0.0), vec4f(0.0), vec4f(0.0), vec4f(0.0));
  var total = 0.0;
  for (var i = 0u; i < 4u; i++) {
    let w = bitcast<f32>(skin[b + 4u + i]);
    if (w > 0.0) { m = m + bones[skin[b + i]] * w; total += w; }
  }
  if (total <= 0.0) { m = mat4x4f(vec4f(1.0, 0.0, 0.0, 0.0), vec4f(0.0, 1.0, 0.0, 0.0), vec4f(0.0, 0.0, 1.0, 0.0), vec4f(0.0, 0.0, 0.0, 1.0)); }
  let p = m * vec4f(src[b], src[b + 1u], src[b + 2u], 1.0);
  let n = (m * vec4f(src[b + 3u], src[b + 4u], src[b + 5u], 0.0)).xyz;
  let nn = n / max(length(n), 1e-8);
  dst[b] = p.x; dst[b + 1u] = p.y; dst[b + 2u] = p.z;
  dst[b + 3u] = nn.x; dst[b + 4u] = nn.y; dst[b + 5u] = nn.z;
  dst[b + 6u] = src[b + 6u]; dst[b + 7u] = src[b + 7u];
}
