# OmeTV Virtual Camera Unblock

**[Install](https://raw.githubusercontent.com/sobakintech/userscripts/main/ometv-unblock/ometv-unblock.user.js)** ([how to](../README.md#installing))

Lets you use OBS and other virtual cameras on [ome.tv](https://ome.tv), which normally blocks them. Your devices keep their real names.

Works with OBS Virtual Camera, DroidCam, NVIDIA Broadcast, XSplit, Snap Camera, ManyCam and most others.

> [!WARNING]
> **Never click Start while your virtual camera is off**, for example when OBS shows its placeholder (the OBS logo on dark blue with a crossed-out camera). ome.tv treats that picture as fake and **instantly bans your account**. Start the virtual camera and check that it shows a live image before you connect.

## How it works

ome.tv checks camera names in your browser against a list of known virtual cameras. The script makes that check pass for every camera. ManyCam has a second check of its own, so for that one the script also changes the name ome.tv sees while the camera is running.
