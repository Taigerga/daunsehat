import threading
from dataclasses import dataclass
from pathlib import Path

import torch
from torch import nn
from torchvision.models import resnet50

from .schemas import ClassEntry, ModelInfoResponse


class ModelPathInvalid(ValueError):
    """Path model berada di luar ML_MODEL_ROOT."""


class ModelNotFound(FileNotFoundError):
    """File checkpoint tidak ditemukan."""


class ModelInvalid(ValueError):
    """Checkpoint tidak bisa dipakai untuk inferensi."""


def resolve_model_path(root: Path, relative: str) -> Path:
    """Mengubah path relatif terhadap ML_MODEL_ROOT menjadi path absolut yang aman."""
    root_resolved = root.resolve()
    candidate = (root_resolved / relative).resolve()
    if not candidate.is_relative_to(root_resolved):
        raise ModelPathInvalid(f"Path model di luar ML_MODEL_ROOT: {relative}")
    return candidate


def build_model(num_classes: int) -> nn.Module:
    model = resnet50(weights=None)
    model.fc = nn.Sequential(nn.Dropout(0.2), nn.Linear(model.fc.in_features, num_classes))
    return model


@dataclass
class LoadedModel:
    version: str
    arch: str
    img_size: int
    temperature: float
    threshold: float
    class_names: list[str]
    model: nn.Module
    device: torch.device

    @property
    def num_classes(self) -> int:
        return len(self.class_names)

    def classes(self) -> list[ClassEntry]:
        return [
            ClassEntry(classIndex=index, className=name)
            for index, name in enumerate(self.class_names)
        ]

    def info(self) -> ModelInfoResponse:
        return ModelInfoResponse(
            version=self.version,
            arch=self.arch,
            imgSize=self.img_size,
            numClasses=self.num_classes,
            temperature=self.temperature,
            threshold=self.threshold,
            classes=self.classes(),
        )


def load_checkpoint(path: Path, version: str) -> LoadedModel:
    if not path.is_file():
        raise ModelNotFound(f"Checkpoint tidak ditemukan: {path}")

    try:
        checkpoint = torch.load(path, map_location="cpu", weights_only=True)
    except Exception as error:  # noqa: BLE001 - semua kegagalan baca = model invalid
        raise ModelInvalid(f"Checkpoint tidak bisa dibaca: {error}") from error

    if not isinstance(checkpoint, dict) or "state_dict" not in checkpoint:
        raise ModelInvalid("Checkpoint harus berisi 'state_dict'.")

    class_names = checkpoint.get("class_names")
    if not isinstance(class_names, list) or not class_names:
        raise ModelInvalid("Checkpoint tidak memuat daftar class_names.")

    try:
        model = build_model(len(class_names))
        model.load_state_dict(checkpoint["state_dict"], strict=True)
    except Exception as error:  # noqa: BLE001
        raise ModelInvalid(f"Bobot model tidak cocok: {error}") from error

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    model.to(device)
    model.eval()

    return LoadedModel(
        version=version,
        arch=str(checkpoint.get("arch", "resnet50")),
        img_size=int(checkpoint.get("img_size", 224)),
        temperature=float(checkpoint.get("temperature", 1.0)),
        threshold=float(checkpoint.get("confidence_threshold", 0.7)),
        class_names=[str(name) for name in class_names],
        model=model,
        device=device,
    )


class ModelRegistry:
    """Menyimpan model aktif dan menggantinya secara atomik saat reload."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._current: LoadedModel | None = None

    @property
    def is_loaded(self) -> bool:
        return self._current is not None

    @property
    def current(self) -> LoadedModel:
        if self._current is None:
            raise RuntimeError("Model belum dimuat.")
        return self._current

    def load(self, path: Path, version: str) -> LoadedModel:
        loaded = load_checkpoint(path, version)
        self._current = loaded
        return loaded

    def reload(self, path: Path, version: str) -> LoadedModel:
        with self._lock:
            loaded = load_checkpoint(path, version)
            current = self._current
            if current is not None and loaded.class_names != current.class_names:
                raise ModelInvalid(
                    "Daftar kelas checkpoint baru berbeda dengan model aktif. "
                    "Model dengan katalog kelas berbeda tidak dapat diaktifkan."
                )
            self._validate_forward(loaded)
            self._current = loaded
            return loaded

    @staticmethod
    def _validate_forward(loaded: LoadedModel) -> None:
        """Forward dummy agar model yang rusak tidak pernah menggantikan model aktif."""
        with torch.inference_mode():
            dummy = torch.zeros(
                1, 3, loaded.img_size, loaded.img_size, device=loaded.device
            )
            output = loaded.model(dummy)
        if tuple(output.shape) != (1, loaded.num_classes):
            raise ModelInvalid(
                f"Output model tidak sesuai: {tuple(output.shape)} != (1, {loaded.num_classes})."
            )


registry = ModelRegistry()
