"""Extract regular files from an untrusted preview artifact into a fresh folder."""

import re
import shutil
import stat
import sys
from pathlib import Path
from zipfile import ZipFile


def extract_preview(archive, destination):
    with ZipFile(archive) as preview:
        entries = preview.infolist()
        names = {entry.filename for entry in entries}
        if len(names) != len(entries) or not {"pr-number.txt", "dist/index.html"} <= names:
            raise ValueError("Expected unique paths, PR metadata, and a homepage")
        if sum(entry.file_size for entry in entries) > 1024**3:
            raise ValueError("Preview exceeds the GitHub Pages 1 GiB site limit")

        for entry in entries:
            name = entry.filename
            mode = stat.S_IFMT(entry.external_attr >> 16)
            if mode not in (0, stat.S_IFDIR if entry.is_dir() else stat.S_IFREG):
                raise ValueError("Preview entries must be regular files or directories")
            if entry.file_size > 100 * 1024**2:
                raise ValueError("Preview file exceeds the GitHub 100 MiB file limit")
            if name != "pr-number.txt":
                parts = name.rstrip("/").split("/")
                if (
                    parts[0] != "dist"
                    or (len(parts) == 1 and not entry.is_dir())
                    or any(not part or part.startswith(".") for part in parts)
                    or re.search(r"[\\:\x00-\x1f\x7f]", name)
                ):
                    raise ValueError("Unsafe or unexpected path in preview artifact")

        metadata = preview.getinfo("pr-number.txt")
        if metadata.file_size > 32:
            raise ValueError("Invalid PR number")
        number = preview.read(metadata).removesuffix(b"\n")
        if not re.fullmatch(rb"[1-9][0-9]*", number):
            raise ValueError("Invalid PR number")

        destination.mkdir()
        for entry in entries:
            if entry.filename == "pr-number.txt" or entry.is_dir():
                continue
            path = destination / entry.filename.removeprefix("dist/")
            path.parent.mkdir(parents=True, exist_ok=True)
            with preview.open(entry) as source, path.open("xb") as target:
                shutil.copyfileobj(source, target)

        return number.decode("ascii")


if __name__ == "__main__":
    print(extract_preview(sys.argv[1], Path(sys.argv[2])))
