"""Bounded pilot download from Argos Open Tech's public archive."""
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
import tempfile
import urllib.request
import zipfile
from argostranslate import package

URL = "https://data.argosopentech.com/argospm/v1/translate-en_nb-1_9.argosmodel"
MAX_BYTES = 100 * 1024 * 1024
# Observed in successful public-model CI 49763339475; not an independent publisher signature.
EXPECTED_BYTES = 66218935
EXPECTED_SHA256 = "57968230195e64e07ed44f3becc9222b9c7f23e88b6cebaeba3d4b56d3d140fc"

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise ValueError("unexpected_model_redirect")

def main():
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "en-nb.argosmodel"
        digest = hashlib.sha256()
        size = 0
        opener = urllib.request.build_opener(NoRedirect())
        with opener.open(URL, timeout=60) as source, path.open("xb") as target:
            if source.status != 200 or source.geturl() != URL:
                raise ValueError("unexpected_model_response")
            while chunk := source.read(1024 * 1024):
                size += len(chunk)
                if size > MAX_BYTES:
                    raise ValueError("model_too_large")
                digest.update(chunk)
                target.write(chunk)
        if size < 1024 * 1024:
            raise ValueError("model_too_small")
        if size != EXPECTED_BYTES or digest.hexdigest() != EXPECTED_SHA256:
            raise ValueError("model_integrity_mismatch")
        with zipfile.ZipFile(path) as archive:
            entries = archive.infolist()
            if not entries or len(entries) > 4096 or sum(x.file_size for x in entries) > 512 * 1024 * 1024:
                raise ValueError("model_archive_size")
            for entry in entries:
                parts = PurePosixPath(entry.filename)
                if parts.is_absolute() or ".." in parts.parts or "\\" in entry.filename or (entry.external_attr >> 16) & 0o170000 == 0o120000:
                    raise ValueError("unsafe_model_entry")
            metadata = [x for x in entries if PurePosixPath(x.filename).name == "metadata.json" and len(PurePosixPath(x.filename).parts) == 2]
            if len(metadata) != 1 or metadata[0].file_size > 65536:
                raise ValueError("model_metadata")
            m = json.loads(archive.read(metadata[0]))
            if m.get("from_code") != "en" or m.get("to_code") != "nb" or str(m.get("package_version")) != "1.9":
                raise ValueError("wrong_model")
        print(json.dumps({"model":"argos-en-nb-1.9","source":URL,"sha256":digest.hexdigest(),"bytes":size,"checksumPinned":True}), flush=True)
        package.install_from_path(path)
if __name__ == "__main__":
    main()
