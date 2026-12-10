"""Generator audio Qwen3-TTS lokal untuk Kotoba Note (N5).

Menggunakan:
- Sampel referensi di luar folder publik web: tts/reference/reference.wav & reference.txt
- Memuat model satu kali, membuat voice_clone_prompt sekali, lalu memakainya ulang.
- Keluaran disimpan ke public/audio/*.wav sesuai sample rate keluaran model.
"""

from __future__ import annotations

import argparse
from pathlib import Path
import sys

ROOT_DIR = Path(__file__).resolve().parent.parent
DEFAULT_REF_WAV = ROOT_DIR / "tts" / "reference" / "reference.wav"
DEFAULT_REF_TXT = ROOT_DIR / "tts" / "reference" / "reference.txt"
PUBLIC_AUDIO_DIR = ROOT_DIR / "public" / "audio"

SAMPLES = [
    ("ohayou.wav", "おはようございます。"),
    ("hajimemashite.wav", "はじめまして。わたしはジュマイディルです。"),
]


def select_model_and_device(requested_model: str | None) -> tuple[str, str, object]:
    import torch

    if torch.cuda.is_available():
        free_bytes, total_bytes = torch.cuda.mem_get_info(0)
        free_gb = free_bytes / (1024**3)
        total_gb = total_bytes / (1024**3)
        gpu_name = torch.cuda.get_device_name(0)
        print(
            f"[Qwen3-TTS] GPU: {gpu_name} | VRAM bebas: {free_gb:.2f} GB / {total_gb:.2f} GB"
        )
        # Model 1.7B-Base butuh ruang aman >= 6 GB VRAM bebas; di bawah itu gunakan 0.6B-Base.
        auto_model = (
            "Qwen/Qwen3-TTS-12Hz-1.7B-Base"
            if free_gb >= 6.0
            else "Qwen/Qwen3-TTS-12Hz-0.6B-Base"
        )
        dtype = torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16
        return requested_model or auto_model, "cuda:0", dtype

    print("[Qwen3-TTS] CUDA tidak tersedia; beralih ke CPU (model 0.6B-Base).")
    return requested_model or "Qwen/Qwen3-TTS-12Hz-0.6B-Base", "cpu", torch.float32


def load_reference(ref_wav: Path, ref_txt: Path) -> tuple[str, str]:
    if not ref_wav.exists() or not ref_txt.exists():
        print(
            "[Qwen3-TTS] Sampel referensi belum tersedia.\n"
            f"  - Letakkan rekaman ucapan bersih di: {ref_wav}\n"
            f"  - Tulis transkrip persisnya di:      {ref_txt}",
            file=sys.stderr,
        )
        sys.exit(1)

    transcript = ref_txt.read_text(encoding="utf-8").strip()
    if not transcript:
        print(f"[Qwen3-TTS] {ref_txt} masih kosong. Isi transkrip persisnya.", file=sys.stderr)
        sys.exit(1)

    return str(ref_wav), transcript


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Hasilkan audio bahasa Jepang dengan Qwen3-TTS voice cloning."
    )
    parser.add_argument("--samples", action="store_true", help="Buat ohayou.wav dan hajimemashite.wav")
    parser.add_argument("--text", type=str, help="Teks bahasa Jepang baru untuk disintesis")
    parser.add_argument("--out", type=str, help="Path file WAV keluaran untuk --text")
    parser.add_argument("--model", type=str, default=None, help="Override nama model Qwen3-TTS")
    parser.add_argument("--ref-wav", type=Path, default=DEFAULT_REF_WAV)
    parser.add_argument("--ref-txt", type=Path, default=DEFAULT_REF_TXT)
    args = parser.parse_args()

    if not args.samples and not args.text:
        parser.error("Gunakan --samples atau --text \"...\" --out public/audio/nama.wav")

    if args.text and not args.out:
        parser.error("Jika memakai --text, sertakan --out (mis. public/audio/kalimat.wav)")

    ref_audio, ref_text = load_reference(args.ref_wav, args.ref_txt)

    import soundfile as sf
    from qwen_tts import Qwen3TTSModel

    model_id, device_map, dtype = select_model_and_device(args.model)
    print(f"[Qwen3-TTS] Memuat model: {model_id} ({device_map}, {dtype})")

    model = Qwen3TTSModel.from_pretrained(
        model_id,
        device_map=device_map,
        dtype=dtype,
    )

    # Buat prompt voice clone satu kali dari reference.wav + reference.txt
    voice_clone_prompt = model.create_voice_clone_prompt(
        ref_audio=ref_audio,
        ref_text=ref_text,
        x_vector_only_mode=False,
    )

    jobs: list[tuple[Path, str]] = []
    if args.samples:
        PUBLIC_AUDIO_DIR.mkdir(parents=True, exist_ok=True)
        for filename, jp_text in SAMPLES:
            jobs.append((PUBLIC_AUDIO_DIR / filename, jp_text))
    if args.text and args.out:
        out_path = Path(args.out)
        if not out_path.is_absolute():
            out_path = ROOT_DIR / out_path
        out_path.parent.mkdir(parents=True, exist_ok=True)
        jobs.append((out_path, args.text.strip()))

    texts = [text for _, text in jobs]
    languages = ["Japanese"] * len(texts)

    wavs, sr = model.generate_voice_clone(
        text=texts,
        language=languages,
        voice_clone_prompt=voice_clone_prompt,
    )

    for (out_path, _), wav in zip(jobs, wavs):
        sf.write(str(out_path), wav, sr)
        print(f"[Qwen3-TTS] Tersimpan: {out_path} (sample_rate={sr} Hz)")


if __name__ == "__main__":
    main()
