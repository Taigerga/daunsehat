import threading
import time

import torch

from .gradcam import generate_gradcam
from .model_loader import registry
from .preprocess import load_image, prepare_tensor
from .schemas import PredictionCandidate, PredictResponse

# Membatasi jumlah inferensi bersamaan agar GPU tidak kehabisan memori.
_inference_semaphore = threading.BoundedSemaphore(2)


def predict_bytes(data: bytes) -> PredictResponse:
    started = time.perf_counter()

    image = load_image(data)
    current = registry.current
    tensor = prepare_tensor(image, current.img_size)

    with _inference_semaphore:
        with torch.inference_mode():
            device_tensor = tensor.to(current.device)
            if current.device.type == "cuda":
                with torch.autocast(device_type="cuda", dtype=torch.bfloat16):
                    logits = current.model(device_tensor)
            else:
                logits = current.model(device_tensor)
        probabilities = torch.softmax(logits.float() / current.temperature, dim=1)[0].cpu()

    top_probabilities, top_indices = torch.topk(probabilities, k=3)
    candidates = [
        PredictionCandidate(
            classIndex=int(index),
            className=current.class_names[int(index)],
            probability=float(probability),
        )
        for probability, index in zip(top_probabilities.tolist(), top_indices.tolist())
    ]

    gradcam_png = generate_gradcam(
        current.model,
        tensor,
        candidates[0].classIndex,
        image,
        output_size=current.img_size,
    )

    latency_ms = max(1, int((time.perf_counter() - started) * 1000))

    return PredictResponse(
        top3=candidates,
        abstained=candidates[0].probability < current.threshold,
        threshold=current.threshold,
        temperature=current.temperature,
        modelVersion=current.version,
        gradcamPng=gradcam_png,
        latencyMs=latency_ms,
    )
