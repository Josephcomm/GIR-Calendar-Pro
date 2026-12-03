# Security policy

## Scope

GIR Calendar Pro runs locally inside Adobe Photoshop (UXP). It makes **no network requests**, collects no telemetry and stores settings only in the plugin's local storage and in the XMP metadata of documents it generates. The only permission requested is `localFileSystem: request` (files chosen by the user in a system dialog).

## Reporting a vulnerability

Please do **not** open a public issue for a security problem. Use GitHub's private reporting: *Security › Report a vulnerability* on this repository. Include the plugin version, Photoshop version, OS and the steps to reproduce. Never attach confidential customer files.

## Supported versions

Only the latest release receives fixes.
