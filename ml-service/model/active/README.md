# PlantVillage ResNet50 Classifier (PyTorch)

## Deskripsi
ResNet50 (bobot ImageNet) yang di-fine-tuning pada PlantVillage, 38 kelas.

## Cara memakai
- Muat `plantvillage_resnet50.pt` dengan `torch.load`, bangun `torchvision.models.resnet50()` dengan
  `fc = Sequential(Dropout(0.3), Linear(2048, 38))`, lalu `load_state_dict`.
- Input 224 x 224 RGB, normalisasi mean (0.485, 0.456, 0.406) dan std (0.229, 0.224, 0.225).
- Bagi logit dengan T = 1.221 sebelum softmax (lihat calibration.json).
- Jika keyakinan terkalibrasi < 0.7, anggap jawaban "tidak yakin".

## Keterbatasan
- PlantVillage difoto di laboratorium dengan latar seragam; kinerja pada foto lapangan belum tentu sama.
- Kemungkinan ada near-duplicate antara train dan test (lihat bagian 13 notebook).
- Model hanya mengenali 38 kelas pada dataset.

## Berkas
plantvillage_resnet50.pt, class_names.json, calibration.json, metrics.json, classification_report.csv,
training_history.csv, splits.csv, confusion_matrix.png, learning_curves.png, gradcam_samples.png
