J, b, dt = 0.02, 0.1, 0.02
torque, load = 0.6, 0.1
speed = 0.0
for k in range(1, 51):
    acceleration = (torque - b*speed - load) / J
    speed += acceleration * dt
    if k in (1, 10, 50):
        print(k, round(speed, 4))
print("equilibrium", (torque-load)/b)
