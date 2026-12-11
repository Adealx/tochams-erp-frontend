
from PIL import Image

SOURCE = "public/logo/tochams-logo.png"
OUTPUT = "public/logo/tochams-logo-deep-blue.png"

# New corporate blue
NEW_BLUE = (5, 15, 248)

image = Image.open(SOURCE).convert("RGBA")
pixels = image.load()

for y in range(image.height):
    for x in range(image.width):

        r, g, b, a = pixels[x, y]

        # Identify existing blue logo pixels.
        if a > 0 and b > r * 1.15 and b > g * 1.05:

            # Preserve antialiasing and original pixel transparency.
            brightness = max(r, g, b) / 255

            pixels[x, y] = (
                min(255, int(NEW_BLUE[0] * brightness)),
                min(255, int(NEW_BLUE[1] * brightness)),
                min(255, int(NEW_BLUE[2] * brightness)),
                a,
            )

image.save(OUTPUT)

print("Deep blue Tochams logo created:", OUTPUT)
