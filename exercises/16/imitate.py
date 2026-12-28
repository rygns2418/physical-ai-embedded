import torch
from torch import nn

torch.manual_seed(7)
torch.set_num_threads(1)
e = torch.tensor([[-.2],[-.1],[.1],[.2]])
u = torch.tensor([[-1.2],[-.6],[.6],[1.2]])
model = nn.Linear(1,1,bias=False)
nn.init.zeros_(model.weight)
optimizer = torch.optim.SGD(model.parameters(), lr=.1)
for step in range(25):
    prediction = model(e/.1)
    loss = ((prediction-u)**2).mean()
    optimizer.zero_grad()
    loss.backward()
    optimizer.step()

with torch.no_grad():
    gain = model.weight.item()/.1
    print(f"gain={gain:.4f}")
    assert abs(gain-6.) < .001
    for initial in (-.30, .15, .35):
        error = initial
        for k in range(20):
            x = torch.tensor([[error/.1]])
            command = model(x).clamp(-1.2,1.2).item()
            error -= .05*command
        print(f"initial={initial:.2f} final={error:.6f}")
        assert abs(error) < .001
