"""Build two self-contained downloads for the Robin Cowork page."""
import os
from pathlib import Path
import subprocess
import zipfile

root = Path(__file__).resolve().parent
dist = root / "dist"
dist.mkdir(exist_ok=True)
exe = dist / "Robin-Cowork.exe"
subprocess.run(["go", "build", "-trimpath", "-buildvcs=false", "-ldflags=-s -w",
                "-o", str(exe), "."], check=True, cwd=root / "desktop",
               env={**os.environ, "GOOS":"windows", "GOARCH":"amd64", "CGO_ENABLED":"0"})

for name, folder in [("Robin-Windows.zip", "desktop"), ("Robin-Tabs.zip", "extension")]:
    source = root / folder
    with zipfile.ZipFile(dist / name, "w", zipfile.ZIP_DEFLATED) as archive:
        if folder == "desktop":
            archive.write(exe, exe.name)
        for path in sorted(source.rglob("*")):
            if not path.is_file() or path.suffix not in {".txt",".go",".mod",".html",".css",".js",".json"}:
                continue
            arc = path.relative_to(source)
            if folder == "desktop" and path.suffix != ".txt":
                arc = Path("source") / arc
            archive.write(path, arc)
