# Silhouettes off the user's rim-lit sheets (black figure, bright contour, dark grey ground).
#   ../a1-move/.venv/Scripts/python.exe -I tools/silhouette.py
# -> measure/<name>_mask.png (the figure filled) and measure/<name>_check.jpg (the mask's outline over the sheet, to check by eye)
# The figure is what the bright rim (> 110) encloses: the rim's gaps closed, the holes filled, the largest pieces kept.
import os, numpy as np, cv2
from scipy import ndimage as ndi
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.normpath(os.path.join(HERE, '..', '..', '..', 'Counterstance', 'dev', 'refs'))
SHEETS = {
    'body': os.path.join(REF, 'bodies', '2026-10-18_user_vee_body_front-side-back.jpg'),
    'face': os.path.join(REF, 'heads', '2026-10-18_user_vee_face_sheet.jpg'),
}
OUT = os.path.join(HERE, 'measure'); os.makedirs(OUT, exist_ok=True)

def mask_of(img, rim=110, dark=16, close=7):
    g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(int)
    # the bright rim or the dark body; the ground's darkest corners are dark too, but they are not ringed by a rim: a piece is the
    # figure's only if a good share of it is rim (the figures sit in their own glow, which keeps their dark apart from the ground's)
    r = g > rim; d = g < dark
    # the ground's own dark: dark pixels joined to the sheet's border through dark (4-connected); the figures never touch the border
    lab, _ = ndi.label(d); edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); ground = np.isin(lab, edge[edge > 0])
    m = (r | (d & ~ground)).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (close, close)))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    rimN = np.bincount(lab.ravel(), weights=r.ravel(), minlength=n)
    keep = [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] > 2000 and rimN[i] / st[i, cv2.CC_STAT_AREA] > 0.04]
    m = ndi.binary_fill_holes(np.isin(lab, keep))
    m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    return m.astype(bool)

if __name__ == '__main__':
    for name, p in SHEETS.items():
        img = cv2.imread(p); m = mask_of(img)
        cv2.imwrite(os.path.join(OUT, f'{name}_mask.png'), (m * 255).astype(np.uint8))
        chk = img.copy(); cs, _ = cv2.findContours(m.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        cv2.drawContours(chk, cs, -1, (0, 0, 255), 2)
        cv2.imwrite(os.path.join(OUT, f'{name}_check.jpg'), chk, [cv2.IMWRITE_JPEG_QUALITY, 85]); print(name, img.shape, m.mean())
