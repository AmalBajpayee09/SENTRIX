"""Download the tested Qwen GGUF on explicit first use."""

from pathlib import Path
from urllib.request import urlopen
import hashlib, shutil

url = "https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q4_k_m.gguf"
expected = "74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db"
target = Path(".local/Qwen2.5-0.5B-Instruct.gguf")
target.parent.mkdir(exist_ok=True)


def valid(p):
    with p.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest() == expected


if not target.exists() or not valid(target):
    print("Downloading local Qwen 2.5 model (491 MB) from Hugging Face. Please wait.")
    tmp = target.with_suffix(".part")
    with urlopen(url, timeout=100) as src, tmp.open("wb") as f:
        shutil.copyfileobj(src, f, 1024 * 1024)
    if not valid(tmp):
        raise SystemExit("Download checksum mismatch. Refusing to load the model.")
    tmp.replace(target)
print("Local model verified.")
