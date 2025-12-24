from setuptools import setup, find_packages

setup(
    name='deepseek-cli-coder',
    version='0.1.0',
    packages=find_packages(),
    entry_points={
        'console_scripts': [
            'deepseek-coder = main:main',
        ],
    },
)
