import addon_utils

module = "bl_ext.user_default.mpfb"
if not addon_utils.check(module)[1] and not addon_utils.enable(module, default_set=True):
    raise RuntimeError("Blender could not load MPFB")
