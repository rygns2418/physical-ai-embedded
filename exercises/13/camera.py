import numpy as np
import cv2
K = np.array([[600., 0., 320.], [0., 600., 240.], [0., 0., 1.]])
D = np.zeros(5)
grid = np.array([[x*.030, y*.030, 0.] for y in range(4)
                 for x in range(6)], dtype=np.float64)
r0 = np.array([.15, -.08, .04])
t0 = np.array([-.05, -.04, .65])
uv, _ = cv2.projectPoints(grid, r0, t0, K, D)
for scale in (1., 2.):
    model = grid*scale
    ok, r, t = cv2.solvePnP(model, uv, K, D,
                            flags=cv2.SOLVEPNP_ITERATIVE)
    assert ok
    back, _ = cv2.projectPoints(model, r, t, K, D)
    rms = np.sqrt(np.mean(np.sum((back-uv)**2, axis=-1)))
    print(f"pitch={30*scale:.0f} mm z={t[2,0]:.4f} m rms={rms:.6f} px")
    assert abs(t[2,0]-scale*t0[2]) < 1e-5 and rms < 1e-4
