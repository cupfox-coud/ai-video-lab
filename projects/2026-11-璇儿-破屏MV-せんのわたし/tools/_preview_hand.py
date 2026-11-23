from PIL import Image
ims = [Image.open(f'assets/clips/Bhand/{i:04d}.png') for i in (29, 45, 80, 120)]
W, H = ims[0].size
o = Image.new('RGB', (W * 2, H * 2), (30, 90, 160))
for k, im in enumerate(ims):
    o.paste(im, ((k % 2) * W, (k // 2) * H), im)
o.resize((W, H)).save('out/hand_check.jpg')
