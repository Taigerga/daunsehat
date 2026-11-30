import base64
import io

import numpy as np
import torch
from PIL import Image

from app.gradcam import generate_gradcam
from app.preprocess import load_image, prepare_tensor


def _decode_png(data_url_free_base64: str) -> Image.Image:
    assert not data_url_free_base64.startswith("data:")
    raw = base64.b64decode(data_url_free_base64, validate=True)
    return Image.open(io.BytesIO(raw))


def test_gradcam_returns_224_rgb_png(loaded_model, png_bytes):
    image = load_image(png_bytes)
    tensor = prepare_tensor(image, loaded_model.img_size)

    with torch.inference_mode():
        logits = loaded_model.model(tensor.to(loaded_model.device))
    class_index = int(logits.argmax(dim=1).item())

    encoded = generate_gradcam(loaded_model.model, tensor, class_index, image)

    overlay = _decode_png(encoded)
    assert overlay.format == "PNG"
    assert overlay.size == (224, 224)
    assert overlay.mode == "RGB"


def test_gradcam_heatmap_is_not_entirely_black(loaded_model, noise_png_bytes):
    image = load_image(noise_png_bytes)
    tensor = prepare_tensor(image, loaded_model.img_size)
    encoded = generate_gradcam(loaded_model.model, tensor, 0, image)
    overlay = _decode_png(encoded)
    assert int(np.asarray(overlay.convert("L")).max()) > 0


def test_gradcam_does_not_leak_grad_state(loaded_model, png_bytes):
    image = load_image(png_bytes)
    tensor = prepare_tensor(image, loaded_model.img_size)
    assert tensor.requires_grad is False

    generate_gradcam(loaded_model.model, tensor, 0, image)

    assert tensor.requires_grad is False
    assert all(parameter.grad is None for parameter in loaded_model.model.parameters())
