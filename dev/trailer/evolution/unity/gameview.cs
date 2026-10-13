var asm = typeof(EditorWindow).Assembly;
var bf = System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.Static;
var gvType = asm.GetType("UnityEditor.GameView");
var sizesType = asm.GetType("UnityEditor.GameViewSizes");
var inst = typeof(ScriptableSingleton<>).MakeGenericType(sizesType).GetProperty("instance", bf).GetValue(null);
var grpType = sizesType.GetProperty("currentGroupType", bf).GetValue(inst);
var group = sizesType.GetMethod("GetGroup", bf).Invoke(inst, new object[] { grpType });
var gt = group.GetType();
int total = (int)gt.GetMethod("GetTotalCount", bf).Invoke(group, null);
var sizeT = asm.GetType("UnityEditor.GameViewSize");
var kindT = asm.GetType("UnityEditor.GameViewSizeType");
int idx = -1;
for (int i = 0; i < total; i++) {
  var s = gt.GetMethod("GetGameViewSize", bf).Invoke(group, new object[] { i });
  if ((int)sizeT.GetProperty("width", bf).GetValue(s) == 1920 && (int)sizeT.GetProperty("height", bf).GetValue(s) == 1080 && sizeT.GetProperty("sizeType", bf).GetValue(s).ToString() == "FixedResolution") { idx = i; break; }
}
if (idx < 0) {
  var ns = System.Activator.CreateInstance(sizeT, new object[] { System.Enum.Parse(kindT, "FixedResolution"), 1920, 1080, "Trailer 1080p" });
  gt.GetMethod("AddCustomSize", bf).Invoke(group, new object[] { ns });
  idx = total;
}
var gv = EditorWindow.GetWindow(gvType);
var prop = gvType.GetProperty("selectedSizeIndex", bf);
if (prop != null) prop.SetValue(gv, idx); else gvType.GetMethod("SizeSelectionCallback", bf).Invoke(gv, new object[] { idx, null });
gv.Repaint();
return $"game view size index {idx} of {total}";
