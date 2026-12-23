"""Compute Grid routing policy; no network calls or credentials."""
def select_backend(*, private=True, cloud_allowed=False, experimental=False, local_ready=True, cloud_ready=False):
    if private or not cloud_allowed:
        if local_ready:
            return 'local'
        raise RuntimeError('Private inference unavailable')
    if experimental and cloud_ready:
        return 'cloud-experimental'
    if local_ready:
        return 'local'
    raise RuntimeError('No authorized backend available')
