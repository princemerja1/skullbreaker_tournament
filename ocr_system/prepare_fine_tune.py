"""
Automated Dataset Preparation & Config Generator for PaddleOCR Fine-Tuning.

Reads your ground-truth labels from low_confidence_crops/rec_gt.txt,
splits them into training (80%) and validation (20%) datasets,
and generates a ready-to-run PaddleOCR YAML config file.

Usage:
    python prepare_fine_tune.py
"""
import os
import random
import sys

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

CROPS_DIR = "low_confidence_crops"
GT_FILE = os.path.join(CROPS_DIR, "rec_gt.txt")
TRAIN_FILE = os.path.join(CROPS_DIR, "rec_gt_train.txt")
VAL_FILE = os.path.join(CROPS_DIR, "rec_gt_val.txt")
CONFIG_FILE = "fine_tune_config.yml"


def main():
    if not os.path.exists(GT_FILE):
        print(f"❌ Error: {GT_FILE} not found. Label crops using Web Studio or label_dataset.py first.")
        return

    entries = []
    with open(GT_FILE, "r", encoding="utf-8") as f:
        for line in f:
            line_str = line.strip()
            if not line_str or "\t" not in line_str:
                continue
            parts = line_str.split("\t", 1)
            img_path, label = parts[0].replace("\\", "/"), parts[1]
            if os.path.exists(img_path):
                entries.append(f"{img_path}\t{label}\n")

    if not entries:
        print("❌ No valid image-label pairs found in rec_gt.txt.")
        return

    # Shuffle and split 80% train / 20% val (at least 1 val sample)
    random.seed(42)
    random.shuffle(entries)
    
    val_count = max(1, int(len(entries) * 0.2)) if len(entries) > 3 else 1
    val_entries = entries[:val_count]
    train_entries = entries[val_count:] if len(entries) > 1 else entries

    with open(TRAIN_FILE, "w", encoding="utf-8") as f:
        f.writelines(train_entries)

    with open(VAL_FILE, "w", encoding="utf-8") as f:
        f.writelines(val_entries)

    print(f"✅ Prepared Fine-Tuning Dataset from {len(entries)} labeled samples:")
    print(f"   - Training samples:   {len(train_entries)} ({TRAIN_FILE})")
    print(f"   - Validation samples: {len(val_entries)} ({VAL_FILE})")

    # Build custom character dictionary combining en_dict.txt + all unique characters in rec_gt.txt
    dict_chars = set()
    en_dict_path = "PaddleOCR/ppocr/utils/en_dict.txt"
    if os.path.exists(en_dict_path):
        with open(en_dict_path, "r", encoding="utf-8") as f:
            for line in f:
                ch = line.strip("\r\n")
                if ch:
                    dict_chars.add(ch)

    for entry in entries:
        parts = entry.strip().split("\t", 1)
        if len(parts) > 1:
            for char in parts[1]:
                dict_chars.add(char)

    dict_file = os.path.join(CROPS_DIR, "custom_dict.txt").replace("\\", "/")
    with open(dict_file, "w", encoding="utf-8") as f:
        for char in sorted(dict_chars):
            f.write(f"{char}\n")

    print(f"✅ Generated custom character dictionary: {dict_file} ({len(dict_chars)} unique characters/symbols)")

    # Download pre-trained recognition model weights if not already present
    pretrained_dir = "pretrained_model"
    pretrained_folder = os.path.join(pretrained_dir, "ch_PP-OCRv3_rec_train")
    pretrained_weights = os.path.join(pretrained_folder, "best_accuracy.pdparams")
    pretrained_prefix = os.path.join(pretrained_folder, "best_accuracy").replace("\\", "/")

    if not os.path.exists(pretrained_weights) and not os.path.exists(pretrained_folder):
        print("📥 Downloading pre-trained PP-OCR recognition weights for fine-tuning...")
        os.makedirs(pretrained_dir, exist_ok=True)
        url = "https://paddleocr.bj.bcebos.com/PP-OCRv3/chinese/ch_PP-OCRv3_rec_train.tar"
        tar_path = os.path.join(pretrained_dir, "ch_PP-OCRv3_rec_train.tar")
        import urllib.request
        import tarfile
        urllib.request.urlretrieve(url, tar_path)
        with tarfile.open(tar_path, "r") as tar:
            tar.extractall(path=pretrained_dir)
        print("✅ Downloaded and extracted pre-trained PP-OCR weights.")

    train_file_yaml = TRAIN_FILE.replace("\\", "/")
    val_file_yaml = VAL_FILE.replace("\\", "/")

    # Write PaddleOCR fine-tuning config YAML (official PP-OCRv4 mobile rec format)
    yaml_content = f"""Global:
  model_name: custom_ppocr_v4
  debug: false
  use_gpu: true
  epoch_num: 50
  log_smooth_window: 10
  print_batch_step: 1
  save_model_dir: ./custom_rec_model
  save_epoch_step: 10
  eval_batch_step: [0, 10]
  cal_metric_during_train: true
  pretrained_model: ./{pretrained_prefix}
  checkpoints: null
  character_dict_path: ./{dict_file}
  max_text_length: 25
  use_space_char: true
  distributed: false
  export_with_pir: false

Optimizer:
  name: Adam
  beta1: 0.9
  beta2: 0.999
  lr:
    name: Cosine
    learning_rate: 0.0005
    warmup_epoch: 2
  regularizer:
    name: L2
    factor: 0.00003

Architecture:
  model_type: rec
  algorithm: SVTR_LCNet
  Transform: null
  Backbone:
    name: PPLCNetV3
    scale: 0.95
  Head:
    name: MultiHead
    head_list:
      - CTCHead:
          Neck:
            name: svtr
            dims: 120
            depth: 2
            hidden_dims: 120
            kernel_size: [1, 3]
            use_guide: True
          Head:
            fc_decay: 0.00001
      - NRTRHead:
          nrtr_dim: 384
          max_text_length: 25

Loss:
  name: MultiLoss
  loss_config_list:
    - CTCLoss:
    - NRTRLoss:

PostProcess:  
  name: CTCLabelDecode

Metric:
  name: RecMetric
  main_indicator: acc

Train:
  dataset:
    name: SimpleDataSet
    data_dir: ./
    label_file_list:
      - {train_file_yaml}
    transforms:
      - DecodeImage:
          img_mode: BGR
          channel_first: false
      - RecAug: null
      - MultiLabelEncode:
          gtc_encode: NRTRLabelEncode
      - RecResizeImg:
          image_shape: [3, 48, 320]
      - KeepKeys:
          keep_keys:
            - image
            - label_ctc
            - label_gtc
            - length
            - valid_ratio
  loader:
    shuffle: true
    batch_size_per_card: 4
    drop_last: false
    num_workers: 0

Eval:
  dataset:
    name: SimpleDataSet
    data_dir: ./
    label_file_list:
      - {val_file_yaml}
    transforms:
      - DecodeImage:
          img_mode: BGR
          channel_first: false
      - MultiLabelEncode:
          gtc_encode: NRTRLabelEncode
      - RecResizeImg:
          image_shape: [3, 48, 320]
      - KeepKeys:
          keep_keys:
            - image
            - label_ctc
            - label_gtc
            - length
            - valid_ratio
  loader:
    shuffle: false
    drop_last: false
    batch_size_per_card: 4
    num_workers: 0
"""
    with open(CONFIG_FILE, "w", encoding="utf-8") as f:
        f.write(yaml_content)

    print(f"✅ Generated fine-tuning config: {CONFIG_FILE}\n")
    print("🚀 Next Steps:")
    print(" 1. Run training:")
    print("    python PaddleOCR/tools/train.py -c fine_tune_config.yml\n")
    print(" 2. Add fine-tuned model path to ocr_system/.env:")
    print("    CUSTOM_REC_MODEL_PATH=custom_rec_model/best_accuracy\n")


if __name__ == "__main__":
    main()
