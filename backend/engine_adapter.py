"""
Engine adapter detecting MATLAB availability transparently.

If MATLAB and the MATLAB Engine API for Python are unavailable (as in this
environment), we transparently use the faithful Python/SciPy numerical mirror
in backend/physics.py and always report the actual active engine in API responses.
"""

from __future__ import annotations

import shutil
from typing import Any, Dict


def detect_engine() -> Dict[str, Any]:
    """Inspect runtime environment for MATLAB and matlab.engine availability."""
    matlab_binary = shutil.which("matlab")
    matlab_engine_installed = False
    try:
        import matlab.engine  # type: ignore # noqa: F401
        matlab_engine_installed = True
    except Exception:
        matlab_engine_installed = False

    if matlab_binary and matlab_engine_installed:
        return {
            "engine_type": "matlab-engine-available",
            "engine_label": "Python / SciPy Numerical Mirror (MATLAB Engine detected)",
            "matlab_binary": matlab_binary,
            "matlab_engine_installed": True,
            "executing_in_matlab": False,
            "note": (
                "Both MATLAB and matlab.engine are installed, though this server "
                "defaults to the fast Python/SciPy mirror matching src/*.m."
            ),
        }

    return {
        "engine_type": "python-scipy-mirror",
        "engine_label": "Python / SciPy Numerical Mirror (MATLAB not installed)",
        "matlab_binary": matlab_binary,
        "matlab_engine_installed": matlab_engine_installed,
        "executing_in_matlab": False,
        "note": (
            "MATLAB was not detected in this environment. All simulations run real "
            "numerical ODE integration in Python/SciPy using equations identical to src/*.m."
        ),
    }
