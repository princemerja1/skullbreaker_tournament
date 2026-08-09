"""
Automated environment detector and package installer for Skullbreaker OCR System.
Detects GPU architecture, CUDA driver version, installs correct PaddlePaddle and PyTorch wheels,
installs requirements, and triggers model pre-downloads.
"""
import re
import subprocess
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")


def detect_cuda_version() -> str | None:
    """Returns '12' for CUDA 12.x, '11' for CUDA 11.x, or None for CPU/unknown."""
    try:
        res = subprocess.run(["nvidia-smi"], capture_output=True, text=True, check=False)
        if res.returncode == 0 and res.stdout:
            match = re.search(r"CUDA Version:\s*(\d+)\.(\d+)", res.stdout)
            if match:
                major = match.group(1)
                print(f"[setup_env] Detected NVIDIA Driver with CUDA {match.group(1)}.{match.group(2)}")
                return major
    except Exception:
        pass
    print("[setup_env] NVIDIA GPU / nvidia-smi not detected or CUDA not available.")
    return None


def run_pip(args: list[str]):
    cmd = [sys.executable, "-m", "pip"] + args
    print(f"\n> {' '.join(cmd)}")
    subprocess.run(cmd, check=True)


def main():
    print("==================================================")
    print("  Skullbreaker OCR - Automatic Environment Setup  ")
    print("==================================================")

    # 0. Check Python Version compatibility
    py_major, py_minor = sys.version_info.major, sys.version_info.minor
    if (py_major, py_minor) >= (3, 13):
        print(f"\n[WARNING] Python {py_major}.{py_minor} detected!")
        print("C-extension libraries (PaddlePaddle, PyTorch, OpenCV) do NOT support Python 3.13/3.14 yet.")
        print(">>> Please install Python 3.10, 3.11, or 3.12 on this PC for full compatibility. <<<\n")

    # 1. Upgrade core pip tools
    print("\n--- Step 1: Upgrading pip & build tools ---")
    run_pip(["install", "--upgrade", "pip", "setuptools", "wheel"])

    # 2. Detect GPU / CUDA and install optimal PaddlePaddle & PyTorch
    cuda_major = detect_cuda_version()

    print("\n--- Step 2: Installing PaddlePaddle & PyTorch ---")
    if cuda_major == "12":
        print("[setup_env] Target: CUDA 12.x GPU build")
        run_pip([
            "install", "paddlepaddle-gpu==2.6.1.post120",
            "-f", "https://www.paddlepaddle.org.cn/whl/windows/mkl/avx/stable.html"
        ])
        run_pip(["install", "torch", "torchvision", "--index-url", "https://download.pytorch.org/whl/cu121"])
    elif cuda_major == "11":
        print("[setup_env] Target: CUDA 11.x GPU build")
        run_pip([
            "install", "paddlepaddle-gpu==2.6.1.post118",
            "-f", "https://www.paddlepaddle.org.cn/whl/windows/mkl/avx/stable.html"
        ])
        run_pip(["install", "torch", "torchvision", "--index-url", "https://download.pytorch.org/whl/cu118"])
    else:
        print("[setup_env] Target: CPU build (universal fallback)")
        run_pip(["install", "paddlepaddle==2.6.1"])
        run_pip(["install", "torch", "torchvision", "--index-url", "https://download.pytorch.org/whl/cpu"])

    # 3. Install remaining dependencies from requirements.txt
    print("\n--- Step 3: Installing general dependencies ---")
    req_file = Path(__file__).parent / "requirements.txt"
    if req_file.exists():
        run_pip(["install", "-r", str(req_file)])

    # 4. Pre-download OCR neural network weights
    print("\n--- Step 4: Pre-downloading OCR models ---")
    download_script = Path(__file__).parent / "download_models.py"
    if download_script.exists():
        subprocess.run([sys.executable, str(download_script)], check=False)

    print("\n==================================================")
    print("  Setup Complete! System is ready to run.         ")
    print("==================================================")


if __name__ == "__main__":
    main()
