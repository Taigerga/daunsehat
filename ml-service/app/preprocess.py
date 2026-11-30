from io import BytesIO

import torch
from PIL import Image, UnidentifiedImageError
from torchvision import transforms

IMAGENET_MEAN = (0.485, 0.456, 0.406)
IMAGENET_STD = (0.229, 0.224, 0.225)
ALLOWED_FORMATS = frozenset({"JPEG", "PNG", "WEBP"})


class UnsupportedImageFormat(ValueError):
    """Berkas bukan JPG/PNG/WEBP yang bisa didekode."""


def load_image(data: bytes) -> Image.Image:
    """Dekode bytes menjadi gambar RGB, menolak format selain JPG/PNG/WEBP."""
    try:
        image = Image.open(BytesIO(data))
        image.load()
    except (UnidentifiedImageError, OSError, ValueError) as error:
        raise UnsupportedImageFormat("Berkas gambar tidak dapat dibaca.") from error

    if image.format not in ALLOWED_FORMATS:
        raise UnsupportedImageFormat(
            f"Format gambar {image.format or 'tidak dikenal'} tidak didukung. Gunakan JPG, PNG, atau WEBP."
        )

    if image.mode != "RGB":
        image = image.convert("RGB")

    return image


def build_transform(img_size: int) -> transforms.Compose:
    if img_size <= 0:
        raise ValueError("img_size harus lebih besar dari 0.")
    return transforms.Compose(
        [
            transforms.Resize((img_size, img_size), antialias=True),
            transforms.ToTensor(),
            transforms.Normalize(IMAGENET_MEAN, IMAGENET_STD),
        ]
    )


def to_tensor(image: Image.Image, img_size: int) -> torch.Tensor:
    """Resize ke img_size x img_size dan skala piksel ke [0, 1] tanpa normalisasi."""
    if img_size <= 0:
        raise ValueError("img_size harus lebih besar dari 0.")
    if image.mode != "RGB":
        image = image.convert("RGB")
    resize = transforms.Resize((img_size, img_size), antialias=True)
    return transforms.ToTensor()(resize(image))


def prepare_tensor(image: Image.Image, img_size: int) -> torch.Tensor:
    """Menghasilkan tensor [1, 3, img_size, img_size] siap inferensi."""
    if image.mode != "RGB":
        image = image.convert("RGB")
    return build_transform(img_size)(image).unsqueeze(0).to(torch.float32).contiguous()
