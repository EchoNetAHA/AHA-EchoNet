# Build stage may download public software/model; runtime is disconnected.
FROM python:3.11-slim
ENV ARGOS_MODEL_PROVIDER=OPENNMT ARGOS_CHUNK_TYPE=MINISBD ARGOS_DEVICE_TYPE=cpu PYTHONDONTWRITEBYTECODE=1 HOME=/home/translator
RUN pip install --no-cache-dir argostranslate==1.11.0 && useradd --create-home --uid 10001 translator
WORKDIR /home/translator
USER translator
COPY --chown=translator:translator worker.py /home/translator/worker.py
RUN python -c 'from pathlib import Path; import urllib.request,hashlib; from argostranslate import package; p=Path("/tmp/en-nb.argosmodel"); urllib.request.urlretrieve("https://argos-net.com/v1/translate-en_nb-1_9.argosmodel",p); print("Downloaded model SHA256:",hashlib.sha256(p.read_bytes()).hexdigest()); package.install_from_path(p); p.unlink()'
RUN printf '%s' '{"originalText":"Research is important. Evidence must be checked.","originalSection":["Introduction"]}' | python worker.py
ENTRYPOINT ["python","/home/translator/worker.py"]
