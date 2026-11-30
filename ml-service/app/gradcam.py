import base64
import threading
from io import BytesIO

import numpy as np
import torch
from PIL import Image

_gradcam_lock = threading.Lock()


def _jet_colormap(cam: np.ndarray) -> np.ndarray:
    """Colormap jet sederhana untuk cam bernilai 0..1, hasil HxWx3 uint8."""
    red = np.clip(1.5 - np.abs(4.0 * cam - 3.0), 0.0, 1.0)
    green = np.clip(1.5 - np.abs(4.0 * cam - 2.0), 0.0, 1.0)
    blue = np.clip(1.5 - np.abs(4.0 * cam - 1.0), 0.0, 1.0)
    return (np.stack([red, green, blue], axis=-1) * 255.0).astype(np.uint8)


def generate_gradcam(
    model: torch.nn.Module,
    tensor: torch.Tensor,
    class_index: int,
    original: Image.Image,
    output_size: int = 224,
    alpha: float = 0.45,
) -> str:
    """Membuat overlay Grad-CAM (base64 PNG) untuk kelas yang diprediksi."""
    with _gradcam_lock:
        device = next(model.parameters()).device
        model.zero_grad(set_to_none=True)

        activations: dict[str, torch.Tensor] = {}
        gradients: dict[str, torch.Tensor] = {}

        def forward_hook(_module, _inputs, output):
            activations["value"] = output

        def backward_hook(_module, _grad_input, grad_output):
            gradients["value"] = grad_output[0]

        forward_handle = model.layer4.register_forward_hook(forward_hook)
        backward_handle = model.layer4.register_full_backward_hook(backward_hook)
        try:
            with torch.enable_grad():
                batch = tensor.to(device).detach().clone().requires_grad_(True)
                logits = model(batch)
                logits[0, class_index].backward()

            activation = activations["value"].detach()[0]
            gradient = gradients["value"].detach()[0]
        finally:
            forward_handle.remove()
            backward_handle.remove()
            model.zero_grad(set_to_none=True)

        weights = gradient.mean(dim=(1, 2))
        cam = torch.relu((weights[:, None, None] * activation).sum(dim=0))

        cam_min = cam.min()
        cam_max = cam.max()
        if float(cam_max - cam_min) > 0:
            cam = (cam - cam_min) / (cam_max - cam_min)
        else:
            cam = torch.zeros_like(cam)

        cam = torch.nn.functional.interpolate(
            cam[None, None, :, :],
            size=(output_size, output_size),
            mode="bilinear",
            align_corners=False,
        )[0, 0]
        heatmap = _jet_colormap(cam.cpu().numpy())

        base = np.asarray(
            original.convert("RGB").resize((output_size, output_size), Image.BILINEAR),
            dtype=np.float32,
        )
        blended = np.clip(base * (1.0 - alpha) + heatmap.astype(np.float32) * alpha, 0, 255).astype(
            np.uint8
        )

        buffer = BytesIO()
        Image.fromarray(blended, mode="RGB").save(buffer, format="PNG", optimize=True)
        return base64.b64encode(buffer.getvalue()).decode("ascii")
