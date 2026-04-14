from setuptools import setup, find_packages

setup(
    name="traindash",
    version="0.1.0",
    description="Python client for TrainDash — stream ML training metrics to a live dashboard.",
    author="Prince Vekariya",
    packages=find_packages(),
    install_requires=["requests>=2.28"],
    python_requires=">=3.8",
    entry_points={"console_scripts": ["traindash=traindash.cli:main"]},
    classifiers=[
        "Programming Language :: Python :: 3",
        "License :: OSI Approved :: MIT License",
        "Intended Audience :: Developers",
    ],
)
