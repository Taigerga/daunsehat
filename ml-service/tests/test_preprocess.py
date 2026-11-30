import io

import pytest
import torch
from PIL import Image

from app.preprocess import (
    IMAGENET_MEAN,
    IMAGENET_STD,
    UnsupportedImageFormat,
    load_image,
    prepare_tensor,
    to_tensor,
)
from conftest import _image_bytes


def test_prepare_tensor_shape_and_dtype(png_bytes):
    tensor = prepare_tensor(load_image(png_bytes), 224)
    assert tensor.shape == (1, 3, 224, 224)
    assert tensor.dtype == torch.float32


def test_to_tensor_scales_pixels_to_unit_range(png_bytes):
    tensor = to_tensor(load_image(png_bytes), 224)
    assert float(tensor.min()) >= 0.0
    assert float(tensor.max()) <= 1.0


def test_prepare_tensor_applies_imagenet_normalization():
    color = (60, 140, 60)
    image = Image.new("RGB", (300, 200), color)
    tensor = prepare_tensor(image, 224)

    for channel, value in enumerate(color):
        expected = (value / 255.0 - IMAGENET_MEAN[channel]) / IMAGENET_STD[channel]
        actual = tensor[0, channel].mean().item()
        assert abs(actual - expected) < 1e-4


def test_prepare_tensor_converts_rgba_to_rgb(rgba_png_bytes):
    image = load_image(rgba_png_bytes)
    assert image.mode == "RGB"
    tensor = prepare_tensor(image, 224)
    assert tensor.shape == (1, 3, 224, 224)


def test_prepare_tensor_converts_grayscale_to_rgb():
    gray = Image.new("L", (120, 120), 90)
    tensor = prepare_tensor(gray, 224)
    assert tensor.shape == (1, 3, 224, 224)


def test_gif_is_rejected(gif_bytes):
    with pytest.raises(UnsupportedImageFormat):
        load_image(gif_bytes)


def test_corrupt_bytes_are_rejected():
    with pytest.raises(UnsupportedImageFormat):
        load_image(b"bukan gambar")


def test_prepare_tensor_rejects_unknown_content():
    with pytest.raises(ValueError):
        prepare_tensor(Image.new("RGB", (10, 10)), 0)


def test_output_size_follows_image_size(png_bytes):
    tensor = prepare_tensor(load_image(png_bytes), 128)
    assert tensor.shape == (1, 3, 128, 128)


def test_png_roundtrip_keeps_mode_rgb(png_bytes):
    image = load_image(png_bytes)
    assert image.mode == "RGB"
    assert image.size == (300, 200)
